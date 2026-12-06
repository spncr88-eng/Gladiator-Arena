#!/usr/bin/env bash
# Serve the playtest tip with Vite + Cloudflare quick tunnel.
# Intended for a dedicated deploy host / long-lived cloud agent.
# Does NOT invent named-tunnel credentials. If CLOUDFLARE_TUNNEL_TOKEN is set
# in the environment (from Cursor secrets / host config), prefer named tunnel.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

PORT="${PLAYTEST_PORT:-5173}"
URL_FILE="${PLAYTEST_URL_FILE:-$ROOT/playtest-tunnel-url.txt}"
LOG_DIR="${PLAYTEST_LOG_DIR:-$ROOT}"
VITE_LOG="$LOG_DIR/playtest-vite.log"
TUNNEL_LOG="$LOG_DIR/playtest-tunnel.log"

mkdir -p "$LOG_DIR"

if [[ ! -d node_modules ]]; then
  npm ci
fi

# Stop prior serve/tunnel for this port if we own the pid files.
if [[ -f "$LOG_DIR/playtest-vite.pid" ]]; then
  old="$(cat "$LOG_DIR/playtest-vite.pid" || true)"
  if [[ -n "${old:-}" ]] && kill -0 "$old" 2>/dev/null; then
    kill "$old" 2>/dev/null || true
  fi
fi
if [[ -f "$LOG_DIR/playtest-tunnel.pid" ]]; then
  old="$(cat "$LOG_DIR/playtest-tunnel.pid" || true)"
  if [[ -n "${old:-}" ]] && kill -0 "$old" 2>/dev/null; then
    kill "$old" 2>/dev/null || true
  fi
fi

# Vite must allow *.trycloudflare.com (see vite.config.ts) for quick tunnels.
nohup npx vite --host 0.0.0.0 --port "$PORT" >"$VITE_LOG" 2>&1 &
echo $! >"$LOG_DIR/playtest-vite.pid"

# Wait for local port
for _ in $(seq 1 60); do
  if curl -fsS "http://127.0.0.1:$PORT/" >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done

if ! command -v cloudflared >/dev/null 2>&1; then
  echo "cloudflared not installed; Vite is on http://127.0.0.1:$PORT/ (no public URL)" >&2
  echo "http://127.0.0.1:$PORT/?setup=multiplayer" | tee "$URL_FILE"
  exit 0
fi

: >"$TUNNEL_LOG"
if [[ -n "${CLOUDFLARE_TUNNEL_TOKEN:-}" ]]; then
  # Named tunnel — stable hostname. Token must come from Spencer's Cloudflare account.
  nohup cloudflared tunnel run --token "$CLOUDFLARE_TUNNEL_TOKEN" >"$TUNNEL_LOG" 2>&1 &
  echo $! >"$LOG_DIR/playtest-tunnel.pid"
  echo "Named tunnel started (token present). Set the stable URL in Project docs/playtest-link.md." | tee "$URL_FILE"
else
  # Quick tunnel — hostname rotates on restart; update playtest-link.md when it changes.
  nohup cloudflared tunnel --url "http://127.0.0.1:$PORT" --no-autoupdate >"$TUNNEL_LOG" 2>&1 &
  echo $! >"$LOG_DIR/playtest-tunnel.pid"

  url=""
  for _ in $(seq 1 60); do
    url="$(grep -Eo 'https://[a-zA-Z0-9-]+\.trycloudflare\.com' "$TUNNEL_LOG" | tail -n1 || true)"
    if [[ -n "$url" ]]; then
      break
    fi
    sleep 0.5
  done

  if [[ -z "$url" ]]; then
    echo "Quick tunnel URL not found yet; check $TUNNEL_LOG" >&2
    exit 1
  fi

  echo "${url}/?setup=multiplayer" | tee "$URL_FILE"
  echo "Update Project Context docs/playtest-link.md with: $url" >&2
fi
