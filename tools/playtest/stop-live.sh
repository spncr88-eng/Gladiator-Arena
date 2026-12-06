#!/usr/bin/env bash
# Stop Vite + cloudflared started by serve-live.sh (pid files only).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
LOG_DIR="${PLAYTEST_LOG_DIR:-$ROOT}"

for name in playtest-vite.pid playtest-tunnel.pid; do
  file="$LOG_DIR/$name"
  if [[ -f "$file" ]]; then
    pid="$(cat "$file" || true)"
    if [[ -n "${pid:-}" ]] && kill -0 "$pid" 2>/dev/null; then
      kill "$pid" 2>/dev/null || true
      echo "Stopped $name ($pid)"
    fi
    rm -f "$file"
  fi
done
