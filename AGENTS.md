# Gladiator Arena

Gladiator Arena is a digital tabletop board game. Pieces, dice, and cards should feel like they sit on a physical table.

Everyday development is this folder on `local/play`, one Cursor window, several local chats, and one game at http://127.0.0.1:5174. The working rules are `.cursor/rules/shared-workspace.mdc`. How to start and recover: `docs/LOCAL-DEV.md`.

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
| In-repo studios | `src/ui-studio/**`, `src/asset-studio/**` | Shells stay free of rules imports. |
| Card Studio | `C:\GameDevelopment\Asset-Studio` | Separate repo. `start.bat` opens http://127.0.0.1:5190, which holds the saved card designs. |

Gameplay, Components, Arena, UI, Cards, and Multiplayer name these areas. They do not restrict which files a feature may touch.

`App.tsx`, `intents.ts`, and `ArenaScene.tsx` are shared integration points. Read them before editing, and preserve changes from other chats.

## Visual bar

- Approved stone tops live in `public/models/arena/original/stone_top/`. Do not redraw them casually.
- Runtime miniatures live in `public/models/`. High-resolution sources stay out of git.
- Decorative meshes must not block hex selection or clicks.
- Hex overlays for movement, deployment, and targets already exist. Reuse them.

## What stays separate

- Asset Studio and its Card Studio module.
- Master Design Lab and the Codex worktrees under the Projects clone. They are archives, not the daily game.
- Old lane worktrees in `C:\GameDevelopment\Gladiator-Arena-wt`. Leave them on disk. Do not start them for ordinary work.
- Remote playtest (`playtest/live` and the Live Host) updates only when Spencer asks.

## Recovery

`known-good` is the last commit where the combined game passed test, lint, and build. To look at it without disturbing this checkout, add a temporary worktree of that branch and start Vite on another port. Do not reset `local/play`.

Historical lane instructions are in `docs/archive/`. They are not the current process.
