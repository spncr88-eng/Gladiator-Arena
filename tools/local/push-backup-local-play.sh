#!/usr/bin/env bash
# Detached / manual push of local/play → origin backup/local-play.
# Never force-pushes. Never touches playtest/live. Never takes the publish lock.
# Coalesce: if another backup push holds the lock, skip.
#
# Env:
#   GA_BACKUP_REMOTE_URL  Override push URL (for dry-fail tests). Default: origin.
#   GIT_TERMINAL_PROMPT=0 so auth never hangs.
set -euo pipefail

PLAYABLE=""
SOURCE_REF="local/play"
BACKUP_REF="backup/local-play"
TIMEOUT_SECONDS=120

while [[ $# -gt 0 ]]; do
  case "$1" in
    --playable) PLAYABLE="${2:-}"; shift 2 ;;
    --source-ref) SOURCE_REF="${2:-}"; shift 2 ;;
    --backup-ref) BACKUP_REF="${2:-}"; shift 2 ;;
    --timeout-seconds) TIMEOUT_SECONDS="${2:-120}"; shift 2 ;;
    *) echo "Unknown arg: $1" >&2; exit 2 ;;
  esac
done

[[ -n "$PLAYABLE" ]] || { echo "Usage: push-backup-local-play.sh --playable <dir>" >&2; exit 2; }
PLAYABLE="$(cd "$PLAYABLE" && pwd -P)"
LOG_DIR="$PLAYABLE/.local-dev"
mkdir -p "$LOG_DIR"
LOG_FILE="$LOG_DIR/publish.log"
STATUS_FILE="$LOG_DIR/backup-last.txt"
LOCK_DIR="$LOG_DIR/backup-push.lock"
PID_FILE="$LOCK_DIR/pid"
LOCK_OWNED=0

log_backup() {
  local msg="$1"
  local line
  line="$(date '+%Y-%m-%d %H:%M:%S') $msg"
  printf '%s\n' "$line" >>"$LOG_FILE" || true
  printf '%s\n' "$line" >"$STATUS_FILE" || true
}

cleanup() {
  if [[ "$LOCK_OWNED" -eq 1 && -d "$LOCK_DIR" ]]; then
    rm -rf "$LOCK_DIR" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

# Coalesce lock (separate from gladiator-publish.lock).
if mkdir "$LOCK_DIR" 2>/dev/null; then
  echo "$$" >"$PID_FILE"
  LOCK_OWNED=1
else
  old_pid=""
  [[ -f "$PID_FILE" ]] && old_pid="$(tr -d ' \n' <"$PID_FILE" || true)"
  if [[ -n "$old_pid" ]] && kill -0 "$old_pid" 2>/dev/null; then
    log_backup "backup/$BACKUP_REF: result=SKIP reason=already-running pid=$old_pid"
    exit 0
  fi
  rm -rf "$LOCK_DIR"
  mkdir "$LOCK_DIR"
  echo "$$" >"$PID_FILE"
  LOCK_OWNED=1
fi

START=$(date +%s)
SHA=""

if [[ "$BACKUP_REF" == "playtest/live" || "$SOURCE_REF" == "playtest/live" ]]; then
  log_backup "backup/$BACKUP_REF: SHA=? result=FAIL reason=error duration=0ms detail=refusing to push playtest/live"
  exit 1
fi

SHA="$(git -C "$PLAYABLE" rev-parse "${SOURCE_REF}^{commit}")"

export GIT_TERMINAL_PROMPT=0
export GCM_INTERACTIVE=never

REMOTE="origin"
if [[ -n "${GA_BACKUP_REMOTE_URL:-}" ]]; then
  REMOTE="$GA_BACKUP_REMOTE_URL"
fi

OUT_FILE="$LOG_DIR/backup-push-stdout.txt"
ERR_FILE="$LOG_DIR/backup-push-stderr.txt"
: >"$OUT_FILE"
: >"$ERR_FILE"

set +e
git -C "$PLAYABLE" push "$REMOTE" "${SOURCE_REF}:${BACKUP_REF}" >"$OUT_FILE" 2>"$ERR_FILE" &
PUSH_PID=$!
ELAPSED=0
EC=0
TIMED_OUT=0
while kill -0 "$PUSH_PID" 2>/dev/null; do
  if [[ "$ELAPSED" -ge "$TIMEOUT_SECONDS" ]]; then
    kill "$PUSH_PID" 2>/dev/null || true
    wait "$PUSH_PID" 2>/dev/null || true
    TIMED_OUT=1
    break
  fi
  sleep 1
  ELAPSED=$((ELAPSED + 1))
done
if [[ "$TIMED_OUT" -eq 0 ]]; then
  wait "$PUSH_PID"
  EC=$?
fi
set -e

NOW=$(date +%s)
MS=$(( (NOW - START) * 1000 ))
ERR_TEXT="$(tr '\n' ' ' <"$ERR_FILE" 2>/dev/null | sed 's/  */ /g' | cut -c1-160 || true)"

if [[ "$TIMED_OUT" -eq 1 ]]; then
  log_backup "backup/$BACKUP_REF: SHA=$SHA result=TIMEOUT duration=${MS}ms"
  exit 1
fi
if [[ "$EC" -eq 0 ]]; then
  log_backup "backup/$BACKUP_REF: SHA=$SHA result=OK duration=${MS}ms"
  exit 0
fi

REASON="push-failed"
case "$ERR_TEXT" in
  *[Aa]uth*|*[Cc]redential*|*[Ll]ogin*|*403*|*401*|*denied*) REASON="auth" ;;
  *[Cc]ould\ not\ resolve*|*network*|*timed\ out*|*unreachable*|*Failed\ to\ connect*) REASON="offline" ;;
  *[Nn]on-fast-forward*|*rejected*) REASON="non-ff" ;;
esac
log_backup "backup/$BACKUP_REF: SHA=$SHA result=FAIL reason=$REASON duration=${MS}ms detail=$ERR_TEXT"
exit 1
