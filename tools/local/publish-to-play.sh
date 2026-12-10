#!/usr/bin/env bash
# Publish a lane worktree into a canonical playable checkout.
# Validates the COMBINED result in a temporary integration worktree first.
# Portable: no game-specific paths hardcoded.
# After a successful fast-forward only: spawns a DETACHED background push of
# local/play → origin backup/local-play (never blocks; never pushes playtest/live).
set -euo pipefail

usage() {
  cat <<'EOF'
Usage: publish-to-play.sh --playable <dir> --from <worktree> [options]

Options:
  --expect-branch <name>  Require playable to be on this branch (default: local/play)
  --commit <sha>          Publish this approved commit (allows dirty WIP in lane)
  --skip-test             Skip npm test in the integration worktree
  --skip-lint             Skip npm run lint in the integration worktree
  --skip-build            Skip npm run build in the integration worktree
  --force-stale-lock      Remove a lock whose owner PID is dead / missing
  --wait-lock-minutes N   Wait up to N minutes for lock (default 0 = fail fast)

Flow:
  1) Lock + preflight (playable clean, expected branch; lane committed unless --commit)
  2) Temp worktree at playable HEAD; merge lane commit there
  3) test / lint / build on the COMBINED tree (once)
  4) Fast-forward playable to the validated tip
  On any failure: playable is left unchanged; lane work is preserved.
EOF
  exit 2
}

PLAYABLE=""
FROM=""
EXPECT_BRANCH="local/play"
COMMIT=""
SKIP_TEST=0
SKIP_LINT=0
SKIP_BUILD=0
FORCE_STALE_LOCK=0
WAIT_LOCK_MINUTES=0
TEMP_WT=""
LOCK_DIR=""
LOCK_OWNED=0
PUBLISH_LOG=""
PUBLISH_START=$(date +%s)
declare -A STAGE_START=()
declare -A STAGE_MS=()
STAGE_ORDER=()

while [[ $# -gt 0 ]]; do
  case "$1" in
    --playable) PLAYABLE="${2:-}"; shift 2 ;;
    --from) FROM="${2:-}"; shift 2 ;;
    --expect-branch) EXPECT_BRANCH="${2:-}"; shift 2 ;;
    --commit) COMMIT="${2:-}"; shift 2 ;;
    --skip-test) SKIP_TEST=1; shift ;;
    --skip-lint) SKIP_LINT=1; shift ;;
    --skip-build) SKIP_BUILD=1; shift ;;
    --force-stale-lock) FORCE_STALE_LOCK=1; shift ;;
    --wait-lock-minutes) WAIT_LOCK_MINUTES="${2:-0}"; shift 2 ;;
    -h|--help) usage ;;
    *) echo "Unknown arg: $1" >&2; usage ;;
  esac
done

[[ -n "$PLAYABLE" && -n "$FROM" ]] || usage

abs_path() {
  local p="$1"
  (cd "$p" && pwd -P)
}

resolve_git_common() {
  local repo="$1"
  local common
  common="$(git -C "$repo" rev-parse --path-format=absolute --git-common-dir 2>/dev/null || true)"
  if [[ -n "$common" && -d "$common" ]]; then
    (cd "$common" && pwd -P)
    return 0
  fi
  common="$(git -C "$repo" rev-parse --git-common-dir)"
  if [[ "$common" = /* || "$common" =~ ^[A-Za-z]:[\\/] ]]; then
    (cd "$common" && pwd -P)
  else
    (cd "$repo" && cd "$common" && pwd -P)
  fi
}

log_line() {
  local msg="$1"
  echo "$msg"
  if [[ -n "$PUBLISH_LOG" ]]; then
    printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$msg" >>"$PUBLISH_LOG" || true
  fi
}

run_logged_npm() {
  local stage="$1"
  shift
  local sidecar=""
  if [[ -n "$PUBLISH_LOG" ]]; then
    sidecar="$(dirname "$PUBLISH_LOG")/publish-${stage}.txt"
  else
    sidecar="${PLAYABLE}/.local-dev/publish-${stage}.txt"
  fi
  mkdir -p "$(dirname "$sidecar")"
  log_line "publish-to-play: $* … full log $sidecar"
  set +e
  (cd "$TEMP_WT" && "$@") >"$sidecar" 2>&1
  local code=$?
  set -e
  cat "$sidecar" || true
  if [[ $code -ne 0 ]]; then
    log_line "----- $stage FAILED (exit $code); last 80 lines -----"
    while IFS= read -r line || [[ -n "$line" ]]; do
      log_line "$line"
    done < <(tail -n 80 "$sidecar")
    echo "FAIL: $* failed ($code). Full log: $sidecar" >&2
    summary ERROR
    exit 1
  fi
}

stage_begin() {
  local name="$1"
  STAGE_START["$name"]=$(date +%s)
  STAGE_ORDER+=("$name")
  log_line "publish-to-play: stage begin [$name]"
}

stage_end() {
  local name="$1"
  local now start ms
  now=$(date +%s)
  start="${STAGE_START[$name]:-$now}"
  ms=$(( (now - start) * 1000 ))
  STAGE_MS["$name"]=$ms
  log_line "publish-to-play: stage end   [$name] ${ms}ms"
}

summary() {
  local result="$1"
  local now total parts=""
  now=$(date +%s)
  total=$(( (now - PUBLISH_START) * 1000 ))
  local k
  for k in "${STAGE_ORDER[@]:-}"; do
    parts+="${k}=${STAGE_MS[$k]:-?}ms, "
  done
  parts+="total=${total}ms"
  log_line "publish-to-play SUMMARY [$result]: $parts"
}

show_last_backup_status() {
  local status_file="$PLAYABLE/.local-dev/backup-last.txt"
  if [[ -f "$status_file" ]]; then
    log_line "last backup: $(tr -d '\r' <"$status_file" | head -1)"
  else
    log_line "last backup: (none yet)"
  fi
}

start_backup_push_detached() {
  local helper
  helper="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/push-backup-local-play.sh"
  if [[ ! -f "$helper" ]]; then
    log_line "WARN: backup helper missing ($helper) — skipping detached backup push"
    return 0
  fi
  show_last_backup_status
  log_line "publish-to-play: spawning detached backup push → origin backup/local-play (non-blocking)"
  chmod +x "$helper" >/dev/null 2>&1 || true
  # Detached: no wait; failures logged only by the helper.
  ( nohup "$helper" --playable "$PLAYABLE" >/dev/null 2>&1 & ) || \
    log_line "WARN: failed to spawn backup push (publish still OK)"
}

PLAYABLE="$(abs_path "$PLAYABLE")"
FROM="$(abs_path "$FROM")"
mkdir -p "$PLAYABLE/.local-dev"
PUBLISH_LOG="$PLAYABLE/.local-dev/publish.log"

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
META_FILE="$LOCK_DIR/meta.json"

cleanup() {
  local ec=$?
  if [[ -n "$TEMP_WT" && -d "$TEMP_WT" ]]; then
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

show_lock_busy() {
  local old_pid="" since="" from_lane="" user=""
  [[ -f "$PID_FILE" ]] && old_pid="$(tr -d ' \n' <"$PID_FILE" || true)"
  if [[ -f "$META_FILE" ]]; then
    since="$(sed -n 's/.*"since"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$META_FILE" | head -1)"
    from_lane="$(sed -n 's/.*"from"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$META_FILE" | head -1)"
    user="$(sed -n 's/.*"user"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$META_FILE" | head -1)"
  fi
  echo "FAIL: publish already in progress (lock $LOCK_DIR)" >&2
  echo "      holder pid=${old_pid:-unknown}" >&2
  [[ -n "$user" ]] && echo "      user=$user" >&2
  [[ -n "$from_lane" ]] && echo "      from=$from_lane" >&2
  [[ -n "$since" ]] && echo "      since=$since (often finishes within ~15m of start)" >&2
  echo "      Tell Spencer and wait for a single re-request — do not loop-retry." >&2
  echo "      Re-run with --force-stale-lock only if you are sure no other publish is running." >&2
}

try_acquire_lock() {
  if mkdir "$LOCK_DIR" 2>/dev/null; then
    echo "$$" >"$PID_FILE"
    printf '{"pid":%s,"since":"%s","user":"%s","from":"%s"}\n' \
      "$$" "$(date -Iseconds 2>/dev/null || date '+%Y-%m-%dT%H:%M:%S%z')" "${USER:-unknown}" "$FROM" >"$META_FILE"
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
    log_line "WARN: removing stale publish lock (pid=${old_pid:-unknown})"
    rm -rf "$LOCK_DIR"
    mkdir "$LOCK_DIR"
    echo "$$" >"$PID_FILE"
    printf '{"pid":%s,"since":"%s","user":"%s","from":"%s"}\n' \
      "$$" "$(date -Iseconds 2>/dev/null || date '+%Y-%m-%dT%H:%M:%S%z')" "${USER:-unknown}" "$FROM" >"$META_FILE"
    LOCK_OWNED=1
    return 0
  fi
  return 1
}

stage_begin lock
deadline=$(( $(date +%s) + WAIT_LOCK_MINUTES * 60 ))
while ! try_acquire_lock; do
  if [[ "$WAIT_LOCK_MINUTES" -le 0 || $(date +%s) -ge $deadline ]]; then
    stage_end lock
    show_lock_busy
    summary LOCK_BUSY
    exit 1
  fi
  log_line "publish-to-play: lock busy — waiting 15s…"
  sleep 15
done
stage_end lock

while IFS= read -r wt_path; do
  [[ -z "$wt_path" ]] && continue
  case "$wt_path" in
    *ga-publish-integ*)
      log_line "WARN: removing leftover integration worktree $wt_path"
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
  summary PLAYABLE_DIRTY
  exit 1
fi

if [[ -n "$(from_git status --porcelain)" && -z "$COMMIT" ]]; then
  echo "FAIL: lane worktree has uncommitted changes — commit before publish (work preserved)" >&2
  echo "      Or pass --commit <approved-sha> to publish only that commit while leaving WIP uncommitted." >&2
  from_git status --short >&2
  summary LANE_DIRTY
  exit 1
fi
if [[ -n "$(from_git status --porcelain)" && -n "$COMMIT" ]]; then
  log_line "WARN: lane working tree is dirty; publishing only --commit SHA (WIP left uncommitted)"
fi

LANE_BRANCH="$(from_git rev-parse --abbrev-ref HEAD)"
if [[ "$LANE_BRANCH" == "HEAD" ]]; then
  echo "FAIL: lane is detached HEAD — check out a branch before publish" >&2
  exit 1
fi
if [[ -n "$COMMIT" ]]; then
  LANE_SHA="$(from_git rev-parse "${COMMIT}^{commit}")"
else
  LANE_SHA="$(from_git rev-parse HEAD)"
fi

PLAY_BRANCH="$(play_git rev-parse --abbrev-ref HEAD)"
if [[ "$PLAY_BRANCH" != "$EXPECT_BRANCH" ]]; then
  echo "FAIL: playable is on '$PLAY_BRANCH' but --expect-branch is '$EXPECT_BRANCH'" >&2
  echo "      Refusing to publish into the wrong branch. Work preserved." >&2
  exit 1
fi

BEFORE="$(play_git rev-parse HEAD)"
log_line "publish-to-play: $LANE_BRANCH ($LANE_SHA) → $PLAY_BRANCH @ $PLAYABLE"

if play_git merge-base --is-ancestor "$LANE_SHA" HEAD; then
  log_line "OK: lane already contained in playable (noop)"
  log_line "playable: $BEFORE (unchanged)"
  summary NOOP
  exit 0
fi

stage_begin integ
TEMP_WT="$(mktemp -d "${TMPDIR:-/tmp}/ga-publish-integ.XXXXXX")"
rmdir "$TEMP_WT"
play_git worktree add --detach "$TEMP_WT" "$BEFORE"
log_line "publish-to-play: integration worktree $TEMP_WT"
stage_end integ

integ_git() { git -C "$TEMP_WT" "$@"; }

stage_begin merge
log_line "publish-to-play: merging lane into integration worktree…"
set +e
integ_git merge --no-ff -m "publish-integ: $LANE_BRANCH into $PLAY_BRANCH" "$LANE_SHA"
MERGE_EC=$?
set -e
if [[ "$MERGE_EC" -ne 0 ]]; then
  echo "FAIL: merge conflict in integration worktree — playable unchanged" >&2
  echo "Conflict paths:" >&2
  integ_git diff --name-only --diff-filter=U >&2 || true
  integ_git merge --abort >/dev/null 2>&1 || true
  stage_end merge
  summary MERGE_CONFLICT
  exit 1
fi
stage_end merge

INTEG_SHA="$(integ_git rev-parse HEAD)"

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
    log_line "publish-to-play: reusing playable node_modules (symlink; lockfile unchanged)"
    return 0
  fi
  if [[ -d "$FROM/node_modules" ]] && ! lockfiles_differ "$TEMP_WT" "$FROM"; then
    ln -s "$FROM/node_modules" "$TEMP_WT/node_modules"
    log_line "publish-to-play: reusing lane node_modules (symlink; lockfile unchanged)"
    return 0
  fi
  run_logged_npm ci npm ci
}

link_or_ci_modules

if [[ "$SKIP_TEST" -ne 1 ]]; then
  stage_begin test
  run_logged_npm test npm test
  stage_end test
fi
if [[ "$SKIP_LINT" -ne 1 ]]; then
  stage_begin lint
  run_logged_npm lint npm run lint
  stage_end lint
fi
if [[ "$SKIP_BUILD" -ne 1 ]]; then
  stage_begin build
  run_logged_npm build npm run build
  stage_end build
fi

if [[ -n "$(play_git status --porcelain)" ]]; then
  echo "FAIL: playable became dirty during validation — refusing update (work preserved)" >&2
  play_git status --short >&2
  summary PLAYABLE_DIRTY_LATE
  exit 1
fi
NOW="$(play_git rev-parse HEAD)"
if [[ "$NOW" != "$BEFORE" ]]; then
  echo "FAIL: playable HEAD moved during publish ($BEFORE → $NOW) — refusing update" >&2
  summary HEAD_MOVED
  exit 1
fi

stage_begin fast-forward
log_line "publish-to-play: fast-forward playable to validated $INTEG_SHA…"
play_git merge --ff-only "$INTEG_SHA"
stage_end fast-forward

AFTER="$(play_git rev-parse HEAD)"
log_line "OK: published $LANE_BRANCH → $PLAY_BRANCH"
log_line "playable: $BEFORE → $AFTER"
log_line "Refresh the Vite playable browser if HMR did not pick up changes."
summary OK
# After FF only — never on failure / never before. Detached; must not delay publish exit.
start_backup_push_detached
