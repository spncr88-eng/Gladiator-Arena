# Playtest deploy host helpers

Linux scripts for a **dedicated deploy host** that serves **`playtest/live`** with Vite + Cloudflare tunnel. Same Gladiator-Arena repo — no second website.

| Script | Purpose |
| --- | --- |
| `pull-live.sh` | `git fetch` + fast-forward to `origin/playtest/live` (refuses dirty / wrong branch) |
| `serve-live.sh` | Start Vite + quick tunnel (or named tunnel if `CLOUDFLARE_TUNNEL_TOKEN` is set) |
| `stop-live.sh` | Stop processes recorded in pid files |

## Quick start

```bash
git fetch origin
git checkout playtest/live
git pull --ff-only origin playtest/live
./tools/playtest/serve-live.sh
# Public URL printed + written to playtest-tunnel-url.txt
# Copy into Project Context docs/playtest-link.md when the hostname changes
```

After a green merge into `playtest/live`:

```bash
./tools/playtest/pull-live.sh
# Vite usually hot-reloads; hard-refresh playtest browsers if needed
```

## Named tunnel (stable hostname)

Blocked until Spencer provides Cloudflare tunnel credentials. Then set `CLOUDFLARE_TUNNEL_TOKEN` on the deploy host (Cursor secret / env) and re-run `serve-live.sh`. Do **not** invent tokens or commit secrets.

Windows local Master Design Lab multiplayer remains `tools/multiplayer/OPEN-MULTIPLAYER.ps1` (ports 5200/5201).
