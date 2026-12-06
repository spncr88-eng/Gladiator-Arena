# Playtest deploy host helpers

Linux scripts for a **dedicated deploy host** that serves **`playtest/live`** with Vite + **Cloudflare Quick Tunnel** (free; hostname rotates only if `cloudflared` restarts). Same Gladiator-Arena repo — no second website.

Spencer’s standing choice: **keep free Quick Tunnel** — no paid hosting/domain required. See Project Context `docs/stable-playtest-url.md`.

| Script | Purpose |
| --- | --- |
| `pull-live.sh` | FF to `origin/playtest/live` (refuses dirty / wrong branch) |
| `serve-live.sh` | Soft-start Vite + tunnel (**never** kills healthy tunnel/Vite) |
| `watch-live.sh` | Soft-pull loop + crash recovery; syncs `playtest-link.md` |
| `sync-playtest-link.sh` | Updates Project `playtest-link.md` hostname + tip SHA |
| `stop-live.sh` | Stop watch / Vite / cloudflared pid files |

## Relaunch (if cloud host / agent dies)

```bash
git fetch origin
git checkout playtest/live
git pull --ff-only origin playtest/live
export PLAYTEST_LOG_DIR=/tmp/gladiator-playtest/logs
export PLAYTEST_URL_FILE=/tmp/gladiator-playtest/url.txt
./tools/playtest/serve-live.sh          # new quick-tunnel URL if cloudflared was dead
./tools/playtest/sync-playtest-link.sh  # pin URL + tip in Project docs/playtest-link.md
nohup ./tools/playtest/watch-live.sh >>"$PLAYTEST_LOG_DIR/playtest-watch.log" 2>&1 &
# Tell coordinator/Spencer the URL if it changed
```

Prefer **not** setting `PLAYTEST_FORCE_RESTART=1` — that kills cloudflared and rotates the public hostname.

## Tip check (non-blocking)

```bash
curl -fsS http://127.0.0.1:5173/api/version
# Lanes: report "merged" after squash; "confirmed live" only if /api/version sha matches — do not poll/wait
```

## Named tunnel (optional later)

Only if Spencer later provides `CLOUDFLARE_TUNNEL_TOKEN`. Do **not** invent tokens. Default remains Quick Tunnel.
