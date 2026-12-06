# Playtest deploy host helpers

Linux scripts for a **dedicated deploy host** that serves **`playtest/live`** with Vite + Cloudflare tunnel. Same Gladiator-Arena repo — no second website.

| Script | Purpose |
| --- | --- |
| `pull-live.sh` | `git fetch` + fast-forward to `origin/playtest/live` (refuses dirty / wrong branch) |
| `serve-live.sh` | Soft-start Vite + tunnel (keeps healthy Vite / rooms; named tunnel if `CLOUDFLARE_TUNNEL_TOKEN` set) |
| `watch-live.sh` | Loop: soft-pull tip every N seconds + restart only dead processes |
| `stop-live.sh` | Stop watch / Vite / cloudflared recorded in pid files |

## Quick start

```bash
git fetch origin
git checkout playtest/live
git pull --ff-only origin playtest/live
./tools/playtest/serve-live.sh
# Public URL printed + written to playtest-tunnel-url.txt
# Copy into Project Context docs/playtest-link.md when the hostname changes

# Hands-off auto-pull (preferred on a persistent host):
nohup ./tools/playtest/watch-live.sh >/dev/null 2>&1 &
```

After a merge into `playtest/live`, `watch-live.sh` (or `./tools/playtest/pull-live.sh`) fast-forwards. Vite HMR usually applies changes without dropping multiplayer rooms. Hard-refresh browsers if needed.

Verify the served tip:

```bash
curl -fsS http://127.0.0.1:5173/api/version
# or via the public tunnel host: /api/version
```

Force a full Vite+tunnel bounce (drops rooms): `PLAYTEST_FORCE_RESTART=1 ./tools/playtest/serve-live.sh`

## Named tunnel (stable hostname)

Blocked until Spencer provides Cloudflare tunnel credentials. Then set `CLOUDFLARE_TUNNEL_TOKEN` on the deploy host (Cursor secret / env) and re-run `serve-live.sh`. Do **not** invent tokens or commit secrets.

See Project Context `docs/stable-playtest-url.md` for ranked hosting options.

Windows local Master Design Lab multiplayer remains `tools/multiplayer/OPEN-MULTIPLAYER.ps1` (ports 5200/5201).
