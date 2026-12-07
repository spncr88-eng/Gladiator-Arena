#!/usr/bin/env bash
# Publish a lane worktree branch into a canonical playable checkout.
# Portable: no game-specific paths hardcoded. No git push / GitHub.
set -euo pipefail

usage() {
  cat <<'EOF'
Usage: publish-to-play.sh --playable <dir> --from <worktree> [--skip-test] [--skip-lint]

Merges the branch checked out in --from into --playable with a lock,
local validation, and no GitHub operations.
EOF
  exit 2
}

PLAYABLE=""
FROM=""
SKIP_TEST=0
SKIP_LINT=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --playable) PLAYABLE="${2:-}"; shift 2 ;;
    --from) FROM="${2:-}"; shift 2 ;;
    --skip-test) SKIP_TEST=1; shift ;;
    --skip-lint) SKIP_LINT=1; shift ;;
    -h|--help) usage ;;
    *) echo "Unknown arg: $1" >&2; usage ;;
  esac
done

[[ -n "$PLAYABLE" && -n "$FROM" ]] || usage
PLAYABLE="$(cd "$PLAYABLE" && pwd)"
FROM="$(cd "$FROM" && pwd)"

if [[ ! -d "$PLAYABLE/.git" && ! -f "$PLAYABLE/.git" ]]; then
  echo "FAIL: playable is not a git checkout: $PLAYABLE" >&2
  exit 1
fi
if [[ ! -d "$FROM/.git" && ! -f "$FROM/.git" ]]; then
  echo "FAIL: from is not a git checkout: $FROM" >&2
  exit 1
fi

play_git() { git -C "$PLAYABLE" "$@"; }
from_git() { git -C "$FROM" "$@"; }

PLAY_COMMON="$(play_git rev-parse --git-common-dir)"
FROM_COMMON="$(from_git rev-parse --git-common-dir)"
# Resolve to absolute for comparison
PLAY_COMMON="$(cd "$PLAYABLE" && cd "$PLAY_COMMON" && pwd)"
FROM_COMMON="$(cd "$FROM" && cd "$FROM_COMMON" && pwd)"
if [[ "$PLAY_COMMON" != "$FROM_COMMON" ]]; then
  echo "FAIL: playable and from do not share the same git directory" >&2
  echo "  playable: $PLAY_COMMON" >&2
  echo "  from:     $FROM_COMMON" >&2
  exit 1
fi

LOCK_DIR="$PLAY_COMMON/gladiator-publish.lock"
cleanup_lock() {
  rmdir "$LOCK_DIR" 2>/dev/null || true
}

if ! mkdir "$LOCK_DIR" 2>/dev/null; then
  echo "FAIL: publish already in progress (lock $LOCK_DIR)" >&2
  exit 1
fi
trap cleanup_lock EXIT

if [[ -n "$(play_git status --porcelain)" ]]; then
  echo "FAIL: playable worktree is dirty — commit/stash there first" >&2
  play_git status --short >&2
  exit 1
fi

if [[ -n "$(from_git status --porcelain)" ]]; then
  echo "FAIL: lane worktree has uncommitted changes — commit before publish" >&2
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
echo "publish-to-play: $LANE_BRANCH ($LANE_SHA) → playable $PLAY_BRANCH @ $PLAYABLE"

if [[ "$SKIP_TEST" -ne 1 ]]; then
  echo "publish-to-play: npm test (in lane)…"
  (cd "$FROM" && npm test)
fi
if [[ "$SKIP_LINT" -ne 1 ]]; then
  echo "publish-to-play: npm run lint (in lane)…"
  (cd "$FROM" && npm run lint)
fi

# Ensure playable can see the lane commit (same object store — already shared).
BEFORE="$(play_git rev-parse HEAD)"
if play_git merge-base --is-ancestor "$LANE_SHA" HEAD; then
  echo "OK: lane $LANE_BRANCH already contained in playable (noop)"
  echo "playable: $BEFORE (unchanged)"
  exit 0
fi

echo "publish-to-play: merging $LANE_BRANCH into $PLAY_BRANCH…"
if ! play_git merge --no-ff -m "publish: merge $LANE_BRANCH into $PLAY_BRANCH" "$LANE_SHA"; then
  echo "FAIL: merge conflict — aborted" >&2
  play_git merge --abort 2>/dev/null || true
  play_git diff --name-only --diff-filter=U >&2 || true
  exit 1
fi

AFTER="$(play_git rev-parse HEAD)"
echo "OK: published $LANE_BRANCH → $PLAY_BRANCH"
echo "playable: $BEFORE → $AFTER"
echo "Refresh the Vite playable browser if HMR did not pick up changes."
