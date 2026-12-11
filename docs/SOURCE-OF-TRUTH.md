# Source of truth (agents — read this)

Short permanent principles. Prefer this file over chat history. Root [`AGENTS.md`](../AGENTS.md) is the shared charter for **Cursor and Codex** (interchangeable agents — no permanent role split).

## Playable game and sibling tools

- **Local daily game:** branch `local/play` on `C:\GameDevelopment\Gladiator-Arena`, one server at http://127.0.0.1:5174. See [`LOCAL-DEV.md`](LOCAL-DEV.md).
- **Master Design Lab:** http://127.0.0.1:5200 — approved visual collection, not the daily tip. See [`../MASTER-DESIGN-LAB.md`](../MASTER-DESIGN-LAB.md).
- **Asset Studio (Card Studio):** separate repo `C:\GameDevelopment\Asset-Studio`, preferred http://127.0.0.1:5190 via `start.bat`. Its charter: that repo’s `AGENTS.md`.
- **GitHub backup:** `backup/local-play`, updated when Spencer says save it. `known-good` is the last validated combined game.
- **Remote playtest:** `playtest/live` and the Live Host, only when Spencer asks.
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

- Everyday work is one shared checkout. Several local chats **and** Codex sessions may edit it; http://127.0.0.1:5174 hot-reloads before any commit.
- Lane worktrees, `sync-lane`, and `publish-to-play` remain on disk for recovery. They are not the daily path. See `docs/archive/`.
- A worktree is opt-in when two tasks must rewrite the same file. It is not the default, because the game server only watches this checkout.
- Never reset `local/play` over unfinished work from any chat or agent.
- Copy the ritual to a future game repo without rebuilding infrastructure.
- One agent **Project per game repo**; keep each game’s knowledge/rules/assets isolated. Asset Studio is its own repo with its own `AGENTS.md`.
- Shared assets must be **explicitly** reusable and license-noted — default is game-private.
- No AI integration manager or monitoring agent for local publish.

### What not to do

- No premature monorepo / `packages/` split for hypothetical titles.
- No empty studio tabs “for later.”
- No mandatory GitHub PR for every local day-to-day edit when using local-first (GitHub remains backup/history/release).
- No unrequested AI monitoring, timers, or status theater.

## Ownership & process

- Architecture and the shared workspace: root [`AGENTS.md`](../AGENTS.md) (Cursor + Codex).
- Gameplay hex overlays (zones, paths, target marks, aura): [`hex-overlay-conventions.md`](hex-overlay-conventions.md).
- Local preview-first (primary on SpencerPC): [`LOCAL-DEV.md`](LOCAL-DEV.md).
- Cloud multi-lane PR playbook (**fallback only**, not local iteration): [`multi-agent-workflow.md`](multi-agent-workflow.md).
- In-repo studio shells: [`../src/ui-studio/README.md`](../src/ui-studio/README.md).
- Separate Card Studio: `C:\GameDevelopment\Asset-Studio\AGENTS.md`.

## Priority

**Gladiator Arena playtest quality first.** Toolkit polish that does not unblock GA waits.
