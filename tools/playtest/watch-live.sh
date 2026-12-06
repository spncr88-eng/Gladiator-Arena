#!/usr/bin/env bash
# Hands-off loop for the deploy host: soft-pull tip + restart only dead Vite/tunnel.
# Prefer this over messaging the live-host agent after every merge.
# Does not kill healthy Vite (preserves in-memory multiplayer rooms).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

LOG_DIR="${PLAYTEST_LOG_DIR:-$ROOT}"
URL_FILE="${PLAYTEST_URL_FILE:-$ROOT/playtest-tunnel-url.txt}"
PORT="${PLAYTEST_PORT:-5173}"
INTERVAL="${PLAYTEST_WATCH_INTERVAL:-30}"
PID_FILE="$LOG_DIR/playtest-watch.pid"

mkdir -p "$LOG_DIR"
echo $$ >"$PID_FILE"

echo "watch-live: interval=${INTERVAL}s tip=playtest/live port=$PORT" >&2

while true; do
  # Soft pull — HMR picks up file changes; no Vite restart on tip move.
  if ! "$ROOT/tools/playtest/pull-live.sh" >>"$LOG_DIR/playtest-watch.log" 2>&1; then
    echo "watch-live: pull-live failed (dirty tree or wrong branch?) — see $LOG_DIR/playtest-watch.log" >&2
  fi

  vite_ok=0
  tun_ok=0
  curl -fsS "http://127.0.0.1:$PORT/" >/dev/null 2>&1 && vite_ok=1 || true
  if [[ -f "$LOG_DIR/playtest-tunnel.pid" ]]; then
    pid="$(cat "$LOG_DIR/playtest-tunnel.pid" || true)"
    if [[ -n "${pid:-}" && "$pid" != "unknown" ]] && kill -0 "$pid" 2>/dev/null; then
      tun_ok=1
    fi
  fi

  if [[ "$vite_ok" -ne 1 || "$tun_ok" -ne 1 ]]; then
    echo "watch-live: recovering (vite_ok=$vite_ok tun_ok=$tun_ok)" >&2
    # Soft serve: only restarts what is down.
    PLAYTEST_LOG_DIR="$LOG_DIR" PLAYTEST_URL_FILE="$URL_FILE" PLAYTEST_PORT="$PORT" \
      "$ROOT/tools/playtest/serve-live.sh" >>"$LOG_DIR/playtest-watch.log" 2>&1 || true
  fi

  sleep "$INTERVAL"
done
