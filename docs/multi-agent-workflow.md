# Multi-agent playtest workflow (repo copy)

Canonical Project Context docs:

- Project store: `docs/multi-agent-workflow.md`
- Playtest URL pin: `docs/playtest-link.md` — **always read; never hardcode hostnames**
- Quick Tunnel SOP: `docs/stable-playtest-url.md`
- Desktop agent access: `docs/desktop-agent-access.md`

**Priority: rapid playtest.** Auto-merge finished lane PRs into `playtest/live`; live host soft-pulls without Spencer. Local `npm test` / lint required; GitHub CI is advisory. **No extra test gates.**

## Playtest tip

**`playtest/live`** — shared integration branch. Only branch the deploy host tracks. **Never force-push.**

## Public URL (Spencer: free Quick Tunnel)

- Current URL lives only in Project **`docs/playtest-link.md`** — lanes must re-read it; do not hardcode `*.trycloudflare.com` hosts.
- Prefer keeping the hostname: do not restart `cloudflared` unless the process is dead.
- On URL change, live host updates `playtest-link.md` immediately and notifies the coordinator.
- `GET /api/version` — optional tip SHA check. Report **merged** after squash; **confirmed live** only if you optionally verify `/api/version` — **do not poll/wait**.

## Lanes (path summary)

| Lane | Own | Negotiate |
| --- | --- | --- |
| Cards | `public/approved/**`, card art/chrome | App shell, catalog wiring into rules |
| Gameplay | `src/rules/**`, `src/data/**`, dice behavior, functional HUD | Board size/spawns, scene interaction props |
| Arena | `src/app/scene/**`, `public/models/**`, lab HTML | App shell, selection contracts |
| Multiplayer | `src/app/multiplayer/**`, `tools/multiplayer/**`, tunnel bits in `vite.config.ts` | App shell, deploy scripts |
| UI Studio | `src/ui-studio/**`, `src/asset-studio/**`, `src/app/ui/gameChrome/**` (presentation), `public/ui/**`, music/SFX UI + `public/audio/**` (local UI lane for now) | Gameplay adapters / App shell tab wiring |

UI Studio merges straight to `playtest/live` (no `assets/ui` branch). Local Desktop pilot: worktree `Gladiator-Arena-wt\ui` on `lane/ui-pilot` → `publish-to-play`. Contract: `docs/ui-studio-foundation.md`.

## Standing orders (every lane)

1. Fetch `origin/playtest/live` before new work.
2. Stay in owned paths; negotiate shared files first.
3. Local `npm test` + `npm run lint` before merge.
4. PR → `playtest/live` → `gh pr merge --auto --squash` (or squash after local validate).
5. Never force-push tip; revert to roll back.
6. Unfinished work stays off live. Do not wait on other lanes or Spencer for routine PRs.
7. Always open playtest from Project `playtest-link.md` (never hardcode old tunnel hosts).
8. After merge, report **merged** — do not block on live confirmation.

## Deploy / relaunch

```bash
# Dedicated live host only:
./tools/playtest/pull-live.sh
./tools/playtest/serve-live.sh    # soft: keeps healthy Vite + cloudflared
./tools/playtest/sync-playtest-link.sh
nohup ./tools/playtest/watch-live.sh &   # soft-pull + crash recovery
```

If the cloud host dies: start Live playtest host agent → checkout `playtest/live` → `serve-live` + `watch-live` → sync `playtest-link.md` → tell coordinator if URL changed. Details: Project `docs/stable-playtest-url.md`.

## CI / auto-merge details

See [`docs/ci-gates.md`](ci-gates.md).
