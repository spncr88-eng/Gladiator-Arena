# Gladiator Arena

## Permanent card rendering standard — December 12, 2026

**Physical presence without sacrificing digital visual quality.** All existing and future card categories, fronts and backs, use the approved Padded Vest technique: original artwork, unlit white faces, sRGB, tone mapping/fog disabled, mipmaps and device-maximum anisotropy, independent lit bodies. Reuse the shared `src/app/scene/cardRendering/` components rather than adding local card materials. See [docs/card-rendering.md](docs/card-rendering.md) for implementation, privacy, export/import and validation requirements. Both Cursor and Codex follow this standard.

Current ecosystem: daily playable game is `C:/GameDevelopment/Gladiator-Arena` on `local/play` at :5174; Master Design Lab at :5200 is visual review. Asset Studio at :5190 owns documents and exports. These current boundaries supersede historical role/branch/port instructions below. Spencer authorized bringing the approved improvements into the daily game on December 12, 2026. The shared card renderer, approved attack/armor dice and health/stamina/focus display are now integrated on `local/play`; steel uses four single blocks, two double blocks and two blanks. See [docs/approved-visual-integration.md](docs/approved-visual-integration.md). Future promotions still require Spencer’s request. No automatic commit or unrelated artwork/rules change is implied.


Gladiator Arena is a digital tabletop board game. Pieces, dice, and cards should feel like they sit on a physical table — premium sculpted miniatures, crafted terrain, and a board-game atmosphere, not a video-game HUD on unrelated art.

This file is the shared agent charter for **Cursor and Codex**. Both are interchangeable development agents. Do not assume permanent role splits (for example “Codex = visuals only” or “Cursor = gameplay only”). Older lane / dual-worktree charters in `docs/archive/` are retired.

Working rules for this checkout: [`.cursor/rules/shared-workspace.mdc`](.cursor/rules/shared-workspace.mdc). Local start and recovery: [`docs/LOCAL-DEV.md`](docs/LOCAL-DEV.md). Short permanent principles: [`docs/SOURCE-OF-TRUTH.md`](docs/SOURCE-OF-TRUTH.md).

## Ecosystem (local-first)

| Surface | Where | Port / URL | Role |
| --- | --- | --- | --- |
| **Daily game** | This repo on `local/play` | http://127.0.0.1:5174 | Live playtest Spencer watches. Hot reload is the preview. |
| **Master Design Lab** | This repo’s Master / `codex/master-design-lab` collection | http://127.0.0.1:5200 | Approved visual collection and design review. Not the daily tip. |
| **Asset Studio (Card Studio)** | Separate repo `C:\GameDevelopment\Asset-Studio` | http://127.0.0.1:5190 via `start.bat` | Card art editor. Does not commit into this game repo. |

Do **not** treat `main`, old lane branches, `cursor/combat-d8-overhaul-a424`, or `codex/master-design-lab` as the daily play tip. Do not start old lane ports, sync a lane, publish, or open another game port for ordinary work.

## Layout

| Area | Where | Guidance |
| --- | --- | --- |
| Rules | `src/rules/**` | Pure TypeScript. No React or Three imports. |
| Game data | `src/data/**` | Attributes, dice tables, arena dimensions. Agree before changing board radius, hex size, or spawns. |
| Match shell | `src/app/App.tsx`, `src/app/playMode.ts` | Composition and intent wiring. Add a hook; do not grow this into the feature. |
| Intents | `src/rules/intents.ts` | One `applyIntent` switch. Put new behavior in its own module and call it from a small case. |
| Table | `src/app/scene/**` | Miniatures, arena, lighting, hex presentation. Keep flat-top axial spacing. |
| HUD | `src/app/ui/**` | Functional controls and presentation. |
| Dice | `src/app/dice/**` | Tray behavior and the 3D dice. Face-to-result mapping stays covered by tests. |
| In-repo studios | `src/ui-studio/**`, `src/asset-studio/**` | Shells stay free of rules imports. Not the separate Asset Studio repo. |
| Card Studio | `C:\GameDevelopment\Asset-Studio` | Separate repo. Its own `AGENTS.md`. |

Gameplay, Components, Arena, UI, Cards, and Multiplayer name areas of the code. They do not permanently assign an agent or restrict which files a feature may touch.

`App.tsx`, `intents.ts`, and `ArenaScene.tsx` are shared integration points. Read them before editing, and preserve changes from other chats or agents.

## Shared workspace safety

Several Cursor chats and Codex sessions may edit this same folder at once. Edits show up in http://127.0.0.1:5174 through hot reload. No commit is required to preview.

- Read a file immediately before changing it. Keep edits you did not make.
- Prefer a new module and a thin hook over a rewrite of `App.tsx`, `intents.ts`, or `ArenaScene.tsx`.
- Do not run `git restore .`, `git reset --hard`, `git clean`, `git stash`, or any other whole-tree discard.
- Stay in this working directory. Worktrees are opt-in when Spencer asks, or when two current tasks must rewrite the same file — say so first. Isolated files do not appear in the game until they are applied back here.
- Inspect `git status` before large edits. If another agent already has unfinished work in a hot file, coordinate or take a narrow path.
- Never force-push shared branches. Never reset `local/play` over unfinished work.

## Preview, test, save, backup

1. **Preview:** keep or use the daily game at http://127.0.0.1:5174. Hot reload is enough for ordinary iteration.
2. **Test:** targeted Vitest for a narrow change. For broad or rules+presentation changes: `npm test`, `npm run lint`, `npm run build`.
3. **Save** only when Spencer says **save it**:
   - Stage only the approved feature’s paths. Do not stage another agent’s unfinished files.
   - If one file mixes unfinished peer work, do not stage that whole file; commit only the approved hunks/paths and say what stayed unstaged.
   - Commit, then back up with `pwsh -File tools/local/push-backup-local-play.ps1 -Playable C:\GameDevelopment\Gladiator-Arena`.
4. **`known-good`** moves forward only when the working tree has no other unfinished work and test, lint, and build have passed. Never force-push it. If peer work blocks validation, keep the feature commit and say the combined game was not validated.

## Design conventions

- Approved stone tops live in `public/models/arena/original/stone_top/`. Do not redraw them casually.
- Runtime miniatures live in `public/models/`. High-resolution sources stay out of git (`source-models/` is local / gitignored).
- Decorative meshes must not block hex selection or clicks.
- Hex overlays for movement, deployment, and targets already exist. Reuse them — see [`docs/hex-overlay-conventions.md`](docs/hex-overlay-conventions.md). Do not invent a new highlight style per ability.
- Visual changes must not silently change gameplay (legal hexes, distances, hit-testing, turns, damage, dice face→result mapping).
- Gameplay changes must not casually overwrite approved art, materials, or camera presentation.

## Boundaries

### Daily game (`local/play` · :5174)

The product tip. Rules, match shell, table presentation, HUD, and dice that players use live here.

### Master Design Lab (:5200)

Approved visual collection and design review. See [`MASTER-DESIGN-LAB.md`](MASTER-DESIGN-LAB.md) and [`tools/master-lab/AGENTS.md`](tools/master-lab/AGENTS.md). It is not a claim that every asset is integrated into daily play. Promote into `local/play` only when Spencer asks. Do not point players at :5200 as the everyday game.

### Asset Studio (:5190)

Separate repository for Card Studio. Editor state and publish preview stay there. It does not autosave into this repo. Integrate card fronts into the game only when Spencer asks, following that repo’s publish contract. Details: `C:\GameDevelopment\Asset-Studio\AGENTS.md`.

### In-repo studio shells

`src/asset-studio/**` and `src/ui-studio/**` are toolkit shells inside this game repo. Keep them free of rules imports. They are not a substitute for the Asset Studio checkout.

## Assets between projects

| Flow | How |
| --- | --- |
| 3D / table art into the game | Optimize into `public/models/**` and implement load/ground/light in `src/app/scene/**`. Large Tripo sources stay in gitignored `source-models/`. See [`docs/asset-sync-workflow.md`](docs/asset-sync-workflow.md) for packaging notes; daily integration tip is still `local/play`. |
| Card numbers from the game → Asset Studio | Asset Studio runs `npm run snapshot` against a Gladiator Arena checkout. The game remains the rules authority; the snapshot is dated presentation text only. |
| Card fronts from Asset Studio → game | Explicit publish preview inside Asset Studio (`publish-preview/`, gitignored). Does **not** write into this repo. A future thin loader would place PNGs (suggested `/published/cards/{catalogId}.png`), leave the front alone, and stamp the existing card back — only when Spencer requests that integration. |
| Approved draft / lab selections | Master Design Lab manifests and galleries. Do not restore experimental art over Spencer-approved selections. |

## What stays separate

- Asset Studio and its Card Studio module (other git repo).
- Master Design Lab as the visual collection tip — archive relative to daily play unless Spencer is reviewing there.
- Old lane worktrees in `C:\GameDevelopment\Gladiator-Arena-wt`. Leave them on disk. Do not start them for ordinary work.
- Remote playtest (`playtest/live` and the Live Host) updates only when Spencer asks.
- `docs/archive/` describes retired process. Do not follow it for everyday development.

## Recovery

`known-good` is the last commit where the combined game passed test, lint, and build. To look at it without disturbing this checkout, add a temporary worktree of that branch and start Vite on another port. Do not reset `local/play`.

## Deeper docs

| Topic | Doc |
| --- | --- |
| Local day-to-day | [`docs/LOCAL-DEV.md`](docs/LOCAL-DEV.md) |
| Permanent principles | [`docs/SOURCE-OF-TRUTH.md`](docs/SOURCE-OF-TRUTH.md) |
| Hex overlays | [`docs/hex-overlay-conventions.md`](docs/hex-overlay-conventions.md) |
| 3D asset packaging | [`docs/asset-sync-workflow.md`](docs/asset-sync-workflow.md) |
| In-repo UI studio | [`src/ui-studio/README.md`](src/ui-studio/README.md) |
| Cloud / PR fallback | [`docs/multi-agent-workflow.md`](docs/multi-agent-workflow.md) (not local iteration) |
