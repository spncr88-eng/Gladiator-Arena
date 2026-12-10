# Source of truth (agents — read this)

Short permanent principles. Prefer this file over chat history.

## Playable game

- **Local daily tip (SpencerPC primary):** branch `local/play` on `C:\GameDevelopment\Gladiator-Arena` — preview-first lanes, then approve/publish. See [`LOCAL-DEV.md`](LOCAL-DEV.md).
- **Cloud / GitHub backup tip:** `playtest/live` (fallback only — not for local iteration).
- **Live public URL:** Project Context `docs/playtest-link.md` (never hardcode Quick Tunnel hostnames).
- Do **not** treat `main`, `cursor/combat-d8-overhaul-a424`, or `codex/master-design-lab` as the live game tip.

## Toolkit vs game (approved 2026-12-07)

Gladiator Arena is the **first consumer** of a gradually reusable toolkit. Do not build a universal engine or empty systems for games that do not exist yet.

| Layer | Owns | Examples |
| --- | --- | --- |
| **Toolkit (generic)** | Studio **shells**, editing/preview/import/export, publish/worktree ritual, portable agent procedures | `src/asset-studio/**` shell, studio tabs, `tools/local/publish-to-play*`, `tools/miniatures` procedures |
| **Game (Gladiator-specific)** | Rules, balance, artwork, templates, schemas, collection styling, preferences | `src/rules/**`, `src/data/**`, `collections/gladiator-arena/**`, `public/approved/**`, GA chrome look |

### Studios

- **Asset Studio / UI Studio / Card Studio (as built):** shells stay **game-independent** — reusable editing, preview, import, configuration, export.
- **Gladiator Arena** supplies templates, schemas, rules wiring, artwork, and collection-specific tokens/styling.
- Register games as **collections** (`gladiator-arena` is the first). Do not hardcode the shell identity to one title.
- A second game should be addable as a new collection **without rewriting** studio architecture.
- Props-only presentation; no rules/game imports inside studio shells. Stable chrome IDs; Gameplay owns behavior adapters.

### Local workflows (portable)

- Worktrees + `tools/local/publish-to-play` / `sync-lane` are **path-parameterized**.
- **Preview-first:** lane Vite (5175/5181/5182/5183) for experiments; playable 5174 only after Spencer approves publish.
- Publish flow: merge approved SHA into a **temporary integration worktree**, run test/lint/build once on the combined tip, then **fast-forward** playable. Conflicts and validation failures leave playable unchanged; lane work is preserved.
- Never **reset** an existing `local/play` that holds unpublished commits (setup fast-forwards or preserves only).
- Copy the ritual to a future game repo without rebuilding infrastructure.
- One Cursor **Project per game**; keep each game’s knowledge/rules/assets isolated.
- Shared assets must be **explicitly** reusable and license-noted — default is game-private.
- No AI integration manager or monitoring agent for local publish.

### What not to do

- No premature monorepo / `packages/` split for hypothetical titles.
- No empty studio tabs “for later.”
- No mandatory GitHub PR for every local day-to-day edit when using local-first (GitHub remains backup/history/release).
- No unrequested AI monitoring, timers, or status theater.

## Ownership & process

- Path ownership and Cursor/Codex charter: root [`AGENTS.md`](../AGENTS.md).
- Gameplay hex overlays (zones, paths, target marks, aura): [`hex-overlay-conventions.md`](hex-overlay-conventions.md).
- Local preview-first (primary on SpencerPC): [`LOCAL-DEV.md`](LOCAL-DEV.md).
- Cloud multi-lane PR playbook (**fallback only**, not local iteration): [`multi-agent-workflow.md`](multi-agent-workflow.md).
- Studio contracts: [`../src/ui-studio/README.md`](../src/ui-studio/README.md), Asset Studio collection registry.

## Priority

**Gladiator Arena playtest quality first.** Toolkit polish that does not unblock GA waits.
