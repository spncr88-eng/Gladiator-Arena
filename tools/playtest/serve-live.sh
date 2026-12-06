#!/usr/bin/env bash
# Serve the playtest tip with Vite + Cloudflare tunnel.
# Soft by default: do not kill a healthy Vite (preserves in-memory multiplayer rooms).
# Does NOT invent named-tunnel credentials. If CLOUDFLARE_TUNNEL_TOKEN is set, prefer named tunnel.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

PORT="${PLAYTEST_PORT:-5173}"
URL_FILE="${PLAYTEST_URL_FILE:-$ROOT/playtest-tunnel-url.txt}"
LOG_DIR="${PLAYTEST_LOG_DIR:-$ROOT}"
VITE_LOG="$LOG_DIR/playtest-vite.log"
TUNNEL_LOG="$LOG_DIR/playtest-tunnel.log"
FORCE_RESTART="${PLAYTEST_FORCE_RESTART:-0}"

mkdir -p "$LOG_DIR"

if [[ ! -d node_modules ]]; then
  npm ci
fi

vite_healthy() {
  curl -fsS "http://127.0.0.1:$PORT/" >/dev/null 2>&1
}

stop_pidfile() {
  local file="$1"
  if [[ -f "$file" ]]; then
    local old
    old="$(cat "$file" || true)"
    if [[ -n "${old:-}" ]] && kill -0 "$old" 2>/dev/null; then
      kill "$old" 2>/dev/null || true
      # give Vite a moment to release the port
      sleep 0.3
    fi
    rm -f "$file"
  fi
}

start_vite() {
  nohup npx vite --host 0.0.0.0 --port "$PORT" >"$VITE_LOG" 2>&1 &
  echo $! >"$LOG_DIR/playtest-vite.pid"
  for _ in $(seq 1 60); do
    if vite_healthy; then
      return 0
    fi
    sleep 0.5
  done
  echo "Vite failed to become healthy on :$PORT — see $VITE_LOG" >&2
  return 1
}

if [[ "$FORCE_RESTART" == "1" ]]; then
  stop_pidfile "$LOG_DIR/playtest-vite.pid"
  stop_pidfile "$LOG_DIR/playtest-tunnel.pid"
fi

if vite_healthy; then
  echo "Vite already healthy on :$PORT — keeping process (multiplayer rooms preserved)." >&2
  if [[ ! -f "$LOG_DIR/playtest-vite.pid" ]]; then
    # Best-effort: record a listener pid if we did not start it.
    echo "unknown" >"$LOG_DIR/playtest-vite.pid"
  fi
else
  stop_pidfile "$LOG_DIR/playtest-vite.pid"
  start_vite
fi

if ! command -v cloudflared >/dev/null 2>&1; then
  echo "cloudflared not installed; Vite is on http://127.0.0.1:$PORT/ (no public URL)" >&2
  echo "http://127.0.0.1:$PORT/?setup=multiplayer" | tee "$URL_FILE"
  exit 0
fi

tunnel_alive() {
  if [[ -f "$LOG_DIR/playtest-tunnel.pid" ]]; then
    local pid
    pid="$(cat "$LOG_DIR/playtest-tunnel.pid" || true)"
    [[ -n "${pid:-}" && "$pid" != "unknown" ]] && kill -0 "$pid" 2>/dev/null
  else
    return 1
  fi
}

recover_url_from_log() {
  local url=""
  if [[ -f "$TUNNEL_LOG" ]]; then
    url="$(grep -Eo 'https://[a-zA-Z0-9-]+\.trycloudflare\.com' "$TUNNEL_LOG" | tail -n1 || true)"
  fi
  if [[ -n "$url" ]]; then
    echo "${url}/?setup=multiplayer" | tee "$URL_FILE" >/dev/null
    echo "$url"
  fi
}

start_tunnel() {
  # Prefer keeping the current public URL — only call this when the tunnel process is dead
  # or PLAYTEST_FORCE_RESTART=1. Quick tunnel hostnames rotate on every cloudflared start.
  stop_pidfile "$LOG_DIR/playtest-tunnel.pid"
  : >"$TUNNEL_LOG"
  if [[ -n "${CLOUDFLARE_TUNNEL_TOKEN:-}" ]]; then
    nohup cloudflared tunnel run --token "$CLOUDFLARE_TUNNEL_TOKEN" >"$TUNNEL_LOG" 2>&1 &
    echo $! >"$LOG_DIR/playtest-tunnel.pid"
    echo "Named tunnel started (token present). Set the stable URL in Project docs/playtest-link.md." | tee "$URL_FILE"
    return 0
  fi

  nohup cloudflared tunnel --url "http://127.0.0.1:$PORT" --no-autoupdate >"$TUNNEL_LOG" 2>&1 &
  echo $! >"$LOG_DIR/playtest-tunnel.pid"

  local url=""
  for _ in $(seq 1 60); do
    url="$(grep -Eo 'https://[a-zA-Z0-9-]+\.trycloudflare\.com' "$TUNNEL_LOG" | tail -n1 || true)"
    if [[ -n "$url" ]]; then
      break
    fi
    sleep 0.5
  done

  if [[ -z "$url" ]]; then
    echo "Quick tunnel URL not found yet; check $TUNNEL_LOG" >&2
    return 1
  fi

  echo "${url}/?setup=multiplayer" | tee "$URL_FILE"
  echo "Quick tunnel hostname may have rotated — sync playtest-link.md." >&2
  if [[ -x "$ROOT/tools/playtest/sync-playtest-link.sh" ]]; then
    "$ROOT/tools/playtest/sync-playtest-link.sh" || true
  fi
}

if [[ "$FORCE_RESTART" == "1" ]]; then
  start_tunnel
elif tunnel_alive; then
  if [[ ! -f "$URL_FILE" ]]; then
    recover_url_from_log >/dev/null || true
  fi
  echo "Tunnel already running — keeping hostname ($(cat "$URL_FILE" 2>/dev/null || echo unknown))." >&2
else
  echo "Tunnel process down — starting new quick tunnel (hostname will likely change)." >&2
  start_tunnel
fi
