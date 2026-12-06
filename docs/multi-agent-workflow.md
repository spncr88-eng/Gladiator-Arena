# Multi-agent playtest workflow (repo copy)

Canonical Project Context doc (full playbook, desktop access, live URL pin):

- Project store: `docs/multi-agent-workflow.md`
- Playtest URL pin: `docs/playtest-link.md`
- Desktop agent access: `docs/desktop-agent-access.md`

## Playtest tip

**`playtest/live`** — shared integration branch. Lane PRs merge here after CI. Dedicated deploy host tracks only this tip.

Historical tips (`cursor/combat-d8-overhaul-a424`, `codex/master-design-lab`, topic PR branches) are not the live deploy target.

## Four lanes (path summary)

| Lane | Own | Negotiate |
| --- | --- | --- |
| Cards | `public/approved/**`, card art/chrome | App shell, catalog wiring into rules |
| Gameplay | `src/rules/**`, `src/data/**`, dice behavior, functional HUD | Board size/spawns, scene interaction props |
| Arena | `src/app/scene/**`, `public/models/**`, lab HTML | App shell, selection contracts |
| Multiplayer | `src/app/multiplayer/**`, `tools/multiplayer/**`, tunnel bits in `vite.config.ts` | App shell, deploy scripts |

Full ownership tables remain in root [`AGENTS.md`](../AGENTS.md) (Cursor/Codex charter) plus the Project Context workflow doc (four-lane overlay).

## Deploy

```bash
# On the dedicated deploy host only:
./tools/playtest/pull-live.sh
./tools/playtest/serve-live.sh
# When quick-tunnel URL changes, update Project Context docs/playtest-link.md
```

Named Cloudflare tunnel preferred once Spencer supplies credentials (never invent). Until then: quick tunnel + URL doc pin.

## CI / auto-merge

See [`docs/ci-gates.md`](ci-gates.md).
