# Stable playtest URL — Quick Tunnel SOP (repo copy)

Canonical Project Context: `docs/stable-playtest-url.md` + live pin `docs/playtest-link.md`.

**Spencer:** keep **free Cloudflare Quick Tunnel**. No paid hosting/domain. Preserve auto-merge → soft pull.

| Rule | Detail |
| --- | --- |
| URL source of truth | Project `playtest-link.md` — **always read; never hardcode** |
| Prefer | Keep current hostname — do not restart `cloudflared` unless dead |
| On URL change | `tools/playtest/sync-playtest-link.sh` + notify coordinator |
| Tip check | `GET /api/version` — **merged** vs optional **confirmed live**; no polling |
| Relaunch | Start Live playtest host → `pull` `playtest/live` → `serve-live` + `watch-live` → sync link doc |

See `tools/playtest/README.md` for commands.
