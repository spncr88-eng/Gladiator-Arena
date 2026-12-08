#!/usr/bin/env bash
# Publish a lane worktree into a canonical playable checkout.
# Validates the COMBINED result in a temporary integration worktree first.
# Portable: no game-specific paths hardcoded. No git push / GitHub.
set -euo pipefail

usage() {
  cat <<'EOF'
Usage: publish-to-play.sh --playable <dir> --from <worktree> [options]

Options:
  --expect-branch <name>  Require playable to be on this branch (default: local/play)
  --skip-test             Skip npm test in the integration worktree
  --skip-lint             Skip npm run lint in the integration worktree
  --skip-build            Skip npm run build in the integration worktree
  --force-stale-lock      Remove a lock whose owner PID is dead / missing

Flow:
  1) Lock + preflight (playable clean, expected branch, lane committed)
  2) Temp worktree at playable HEAD; merge lane there
  3) test / lint / build on the COMBINED tree (once)
  4) Fast-forward playable to the validated tip
  On any failure: playable is left unchanged; lane work is preserved.
EOF
  exit 2
}

PLAYABLE=""
FROM=""
EXPECT_BRANCH="local/play"
SKIP_TEST=0
SKIP_LINT=0
SKIP_BUILD=0
FORCE_STALE_LOCK=0
TEMP_WT=""
LOCK_DIR=""
LOCK_OWNED=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --playable) PLAYABLE="${2:-}"; shift 2 ;;
    --from) FROM="${2:-}"; shift 2 ;;
    --expect-branch) EXPECT_BRANCH="${2:-}"; shift 2 ;;
    --skip-test) SKIP_TEST=1; shift ;;
    --skip-lint) SKIP_LINT=1; shift ;;
    --skip-build) SKIP_BUILD=1; shift ;;
    --force-stale-lock) FORCE_STALE_LOCK=1; shift ;;
    -h|--help) usage ;;
    *) echo "Unknown arg: $1" >&2; usage ;;
  esac
done

[[ -n "$PLAYABLE" && -n "$FROM" ]] || usage

abs_path() {
  # Resolve to absolute; works for existing dirs (including Windows Git Bash).
  local p="$1"
  (cd "$p" && pwd -P)
}

resolve_git_common() {
  # Print absolute git common dir for a worktree/checkout.
  local repo="$1"
  local common
  common="$(git -C "$repo" rev-parse --path-format=absolute --git-common-dir 2>/dev/null || true)"
  if [[ -n "$common" && -d "$common" ]]; then
    (cd "$common" && pwd -P)
    return 0
  fi
  # Older git: may return relative or bare .git
  common="$(git -C "$repo" rev-parse --git-common-dir)"
  if [[ "$common" = /* || "$common" =~ ^[A-Za-z]:[\\/] ]]; then
    (cd "$common" && pwd -P)
  else
    (cd "$repo" && cd "$common" && pwd -P)
  fi
}

PLAYABLE="$(abs_path "$PLAYABLE")"
FROM="$(abs_path "$FROM")"

if [[ ! -e "$PLAYABLE/.git" ]]; then
  echo "FAIL: playable is not a git checkout: $PLAYABLE" >&2
  exit 1
fi
if [[ ! -e "$FROM/.git" ]]; then
  echo "FAIL: from is not a git checkout: $FROM" >&2
  exit 1
fi

play_git() { git -C "$PLAYABLE" "$@"; }
from_git() { git -C "$FROM" "$@"; }

PLAY_COMMON="$(resolve_git_common "$PLAYABLE")"
FROM_COMMON="$(resolve_git_common "$FROM")"
if [[ "$PLAY_COMMON" != "$FROM_COMMON" ]]; then
  echo "FAIL: playable and from do not share the same git directory" >&2
  echo "  playable: $PLAY_COMMON" >&2
  echo "  from:     $FROM_COMMON" >&2
  exit 1
fi

LOCK_DIR="$PLAY_COMMON/gladiator-publish.lock"
PID_FILE="$LOCK_DIR/pid"

cleanup() {
  local ec=$?
  if [[ -n "$TEMP_WT" && -d "$TEMP_WT" ]]; then
    # Never leave a merge in progress in the temp tree; drop the worktree.
    git -C "$TEMP_WT" merge --abort >/dev/null 2>&1 || true
    git -C "$PLAYABLE" worktree remove --force "$TEMP_WT" >/dev/null 2>&1 \
      || rm -rf "$TEMP_WT" >/dev/null 2>&1 \
      || true
    git -C "$PLAYABLE" worktree prune >/dev/null 2>&1 || true
  fi
  if [[ "$LOCK_OWNED" -eq 1 && -d "$LOCK_DIR" ]]; then
    rm -rf "$LOCK_DIR" >/dev/null 2>&1 || true
  fi
  exit "$ec"
}
trap cleanup EXIT

acquire_lock() {
  if mkdir "$LOCK_DIR" 2>/dev/null; then
    echo "$$" >"$PID_FILE"
    LOCK_OWNED=1
    return 0
  fi
  local old_pid=""
  if [[ -f "$PID_FILE" ]]; then
    old_pid="$(tr -d ' \n' <"$PID_FILE" || true)"
  fi
  local stale=0
  if [[ -z "$old_pid" ]]; then
    stale=1
  elif ! kill -0 "$old_pid" 2>/dev/null; then
    stale=1
  fi
  if [[ "$stale" -eq 1 || "$FORCE_STALE_LOCK" -eq 1 ]]; then
    echo "WARN: removing stale publish lock (pid=${old_pid:-unknown})" >&2
    rm -rf "$LOCK_DIR"
    mkdir "$LOCK_DIR"
    echo "$$" >"$PID_FILE"
    LOCK_OWNED=1
    return 0
  fi
  echo "FAIL: publish already in progress (lock $LOCK_DIR pid=$old_pid)" >&2
  echo "      Re-run with --force-stale-lock only if you are sure no other publish is running." >&2
  exit 1
}

acquire_lock

# Drop orphaned integration worktrees left by interrupted publishes (lock serializes).
while IFS= read -r wt_path; do
  [[ -z "$wt_path" ]] && continue
  case "$wt_path" in
    *ga-publish-integ*)
      echo "WARN: removing leftover integration worktree $wt_path" >&2
      play_git worktree remove --force "$wt_path" >/dev/null 2>&1 \
        || rm -rf "$wt_path" >/dev/null 2>&1 \
        || true
      ;;
  esac
done < <(play_git worktree list --porcelain 2>/dev/null | awk '/^worktree /{print substr($0,10)}')
play_git worktree prune >/dev/null 2>&1 || true

if [[ -n "$(play_git status --porcelain)" ]]; then
  echo "FAIL: playable worktree is dirty — commit/stash there first (work preserved)" >&2
  play_git status --short >&2
  exit 1
fi
if [[ -n "$(from_git status --porcelain)" ]]; then
  echo "FAIL: lane worktree has uncommitted changes — commit before publish (work preserved)" >&2
  from_git status --short >&2
  exit 1
fi

LANE_BRANCH="$(from_git rev-parse --abbrev-ref HEAD)"
LANE_SHA="$(from_git rev-parse HEAD)"
if [[ "$LANE_BRANCH" == "HEAD" ]]; then
  echo "FAIL: lane is detached HEAD — check out a branch before publish" >&2
  exit 1
fi

PLAY_BRANCH="$(play_git rev-parse --abbrev-ref HEAD)"
if [[ "$PLAY_BRANCH" != "$EXPECT_BRANCH" ]]; then
  echo "FAIL: playable is on '$PLAY_BRANCH' but --expect-branch is '$EXPECT_BRANCH'" >&2
  echo "      Refusing to publish into the wrong branch. Work preserved." >&2
  exit 1
fi

BEFORE="$(play_git rev-parse HEAD)"
echo "publish-to-play: $LANE_BRANCH ($LANE_SHA) → $PLAY_BRANCH @ $PLAYABLE"

if play_git merge-base --is-ancestor "$LANE_SHA" HEAD; then
  echo "OK: lane already contained in playable (noop)"
  echo "playable: $BEFORE (unchanged)"
  exit 0
fi

# --- Temporary integration worktree (combined merge + validate) ---
TEMP_WT="$(mktemp -d "${TMPDIR:-/tmp}/ga-publish-integ.XXXXXX")"
# Replace empty dir with a real worktree at playable HEAD
rmdir "$TEMP_WT"
play_git worktree add --detach "$TEMP_WT" "$BEFORE"
echo "publish-to-play: integration worktree $TEMP_WT"

integ_git() { git -C "$TEMP_WT" "$@"; }

echo "publish-to-play: merging lane into integration worktree…"
set +e
integ_git merge --no-ff -m "publish-integ: $LANE_BRANCH into $PLAY_BRANCH" "$LANE_SHA"
MERGE_EC=$?
set -e
if [[ "$MERGE_EC" -ne 0 ]]; then
  echo "FAIL: merge conflict in integration worktree — playable unchanged" >&2
  echo "Conflict paths:" >&2
  integ_git diff --name-only --diff-filter=U >&2 || true
  integ_git merge --abort >/dev/null 2>&1 || true
  exit 1
fi

INTEG_SHA="$(integ_git rev-parse HEAD)"

# Reuse node_modules when possible (no duplicate npm ci), but not if lockfiles differ.
lockfiles_differ() {
  local a="$1" b="$2" f
  for f in package-lock.json package.json; do
    if [[ -f "$a/$f" && -f "$b/$f" ]]; then
      if ! cmp -s "$a/$f" "$b/$f"; then
        return 0
      fi
    elif [[ -f "$a/$f" || -f "$b/$f" ]]; then
      return 0
    fi
  done
  return 1
}

link_or_ci_modules() {
  if [[ -d "$TEMP_WT/node_modules" ]]; then
    return 0
  fi
  if [[ -d "$PLAYABLE/node_modules" ]] && ! lockfiles_differ "$TEMP_WT" "$PLAYABLE"; then
    ln -s "$PLAYABLE/node_modules" "$TEMP_WT/node_modules"
    echo "publish-to-play: reusing playable node_modules (symlink; lockfile unchanged)"
    return 0
  fi
  if [[ -d "$FROM/node_modules" ]] && ! lockfiles_differ "$TEMP_WT" "$FROM"; then
    ln -s "$FROM/node_modules" "$TEMP_WT/node_modules"
    echo "publish-to-play: reusing lane node_modules (symlink; lockfile unchanged)"
    return 0
  fi
  echo "publish-to-play: npm ci (integration worktree; missing modules or package-lock changed)…"
  (cd "$TEMP_WT" && npm ci)
}

link_or_ci_modules

if [[ "$SKIP_TEST" -ne 1 ]]; then
  echo "publish-to-play: npm test (combined)…"
  (cd "$TEMP_WT" && npm test)
fi
if [[ "$SKIP_LINT" -ne 1 ]]; then
  echo "publish-to-play: npm run lint (combined)…"
  (cd "$TEMP_WT" && npm run lint)
fi
if [[ "$SKIP_BUILD" -ne 1 ]]; then
  echo "publish-to-play: npm run build (combined)…"
  (cd "$TEMP_WT" && npm run build)
fi

# Playable still at BEFORE and clean — fast-forward to validated tip
if [[ -n "$(play_git status --porcelain)" ]]; then
  echo "FAIL: playable became dirty during validation — refusing update (work preserved)" >&2
  play_git status --short >&2
  exit 1
fi
NOW="$(play_git rev-parse HEAD)"
if [[ "$NOW" != "$BEFORE" ]]; then
  echo "FAIL: playable HEAD moved during publish ($BEFORE → $NOW) — refusing update" >&2
  exit 1
fi

echo "publish-to-play: fast-forward playable to validated $INTEG_SHA…"
play_git merge --ff-only "$INTEG_SHA"

AFTER="$(play_git rev-parse HEAD)"
echo "OK: published $LANE_BRANCH → $PLAY_BRANCH"
echo "playable: $BEFORE → $AFTER"
echo "Refresh the Vite playable browser if HMR did not pick up changes."
