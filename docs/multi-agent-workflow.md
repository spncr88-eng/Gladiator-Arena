# Multi-agent playtest workflow (repo copy)

Canonical Project Context doc (full playbook, desktop access, live URL pin):

- Project store: `docs/multi-agent-workflow.md`
- Playtest URL pin: `docs/playtest-link.md`
- Desktop agent access: `docs/desktop-agent-access.md`

**Priority: rapid playtest.** Auto-merge finished lane PRs into `playtest/live`; live host deploys without Spencer. Local `npm test` / lint required; GitHub CI is advisory.

## Playtest tip

**`playtest/live`** — shared integration branch. Only branch the deploy host tracks. **Never force-push.**

## Four lanes (path summary)

| Lane | Own | Negotiate |
| --- | --- | --- |
| Cards | `public/approved/**`, card art/chrome | App shell, catalog wiring into rules |
| Gameplay | `src/rules/**`, `src/data/**`, dice behavior, functional HUD | Board size/spawns, scene interaction props |
| Arena | `src/app/scene/**`, `public/models/**`, lab HTML | App shell, selection contracts |
| Multiplayer | `src/app/multiplayer/**`, `tools/multiplayer/**`, tunnel bits in `vite.config.ts` | App shell, deploy scripts |

## Standing orders (every lane)

1. Fetch `origin/playtest/live` before new work.
2. Stay in owned paths; negotiate shared files first.
3. Local `npm test` + `npm run lint` before merge.
4. PR → `playtest/live` → `gh pr merge --auto --squash` (or squash after local validate).
5. Never force-push tip; revert to roll back.
6. Unfinished work stays off live. Do not wait on other lanes or Spencer for routine PRs.

## Deploy

```bash
# Dedicated live host only:
./tools/playtest/pull-live.sh
./tools/playtest/serve-live.sh
# Update Project Context docs/playtest-link.md if tunnel hostname changes
```

## CI / auto-merge details

See [`docs/ci-gates.md`](ci-gates.md).
