#!/usr/bin/env bash
# Fast-forward the deploy checkout to origin/playtest/live.
# Safe default: refuse if the worktree is dirty or not on playtest/live.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

BRANCH="${PLAYTEST_BRANCH:-playtest/live}"

git fetch origin "$BRANCH"

current="$(git rev-parse --abbrev-ref HEAD)"
if [[ "$current" != "$BRANCH" ]]; then
  echo "Checkout is on '$current'; expected '$BRANCH'." >&2
  echo "Run: git checkout $BRANCH" >&2
  exit 1
fi

if [[ -n "$(git status --porcelain)" ]]; then
  echo "Worktree dirty — refusing to pull live tip. Commit/stash deploy-host-only files first." >&2
  git status --short >&2
  exit 1
fi

before="$(git rev-parse HEAD)"
git merge --ff-only "origin/$BRANCH"
after="$(git rev-parse HEAD)"

echo "playtest tip: $before -> $after ($BRANCH)"
if [[ "$before" != "$after" ]]; then
  echo "Tip moved. Vite HMR/cold refresh should pick up changes; hard-refresh browsers if needed."
fi
