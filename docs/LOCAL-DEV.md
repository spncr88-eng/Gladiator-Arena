# Local development

One checkout, one game, several chats. Cursor and Codex are interchangeable agents on this folder — see root [`AGENTS.md`](../AGENTS.md).

## Daily use

1. Double-click **Start Gladiator Arena**. The shortcut is unchanged. It starts the game at http://127.0.0.1:5174 and opens that tab.
2. Open this folder: `C:\GameDevelopment\Gladiator-Arena`, branch `local/play`.
3. Use multiple Cursor chats and/or Codex sessions in this same folder. Edits show up in the open game through hot reload. No publish and no commit is required to see them.
4. When a feature looks right, say **save it**. That session commits only its own files and backs up `local/play` to GitHub `backup/local-play`.

The desktop shortcut runs `C:\GameDevelopment\Start-Gladiator-Arena.cmd`, which calls `tools/local/start-playable.ps1`.

## One server

| Port | What |
| --- | --- |
| **5174** | The game. This is the only server the shortcut starts. |

Asset Studio is separate. `C:\GameDevelopment\Asset-Studio\start.bat` opens Card Studio at http://127.0.0.1:5190. `npm run dev` in that repo binds 5180 and does not see the saved cards.

Old lane ports 5175, 5181, 5182, and 5183 are not started. To start them again:

```powershell
pwsh -File C:\GameDevelopment\Gladiator-Arena\tools\local\start-playable.ps1 -WithLanes
```

## Several chats / agents

- New Cursor chats and Codex sessions belong on this folder, not on a lane worktree and not in a separate worktree by default.
- Worktrees are available when two features must rewrite the same file, or for a risky experiment. Apply the result back here to see it in the game.
- `docs/archive/` describes the old lane system and retired Cursor-vs-Codex branch ownership. Do not follow it.

## Save and known-good

- **save it** commits the approved feature, validates what it can, and pushes `backup/local-play`.
- If another chat has unfinished edits that block test, lint, or build, the approved commit still stands. `known-good` stays where it is.
- `known-good` moves forward only when the working tree is otherwise clean and `npm test`, `npm run lint`, and `npm run build` pass.
- Tag `known-good-2026-12-10` is the validated game that includes the floating dice tray. Branch `known-good` fast-forwards only after test, lint, and build pass on a clean tree.

To run that baseline beside the live game, without moving `local/play`:

```powershell
git worktree add C:\GameDevelopment\Gladiator-Arena-wt\known-good known-good
pwsh -NoProfile -Command "Set-Location 'C:\GameDevelopment\Gladiator-Arena-wt\known-good'; npm run dev -- --host 127.0.0.1 --port 5176 --strictPort"
```

Open http://127.0.0.1:5176 . Stop that server when you are done, then `git worktree remove C:\GameDevelopment\Gladiator-Arena-wt\known-good`. The known-good checkout needs its own `npm ci` the first time.

## Still on disk

Lane worktrees, `sync-lane.ps1`, and `publish-to-play.ps1` remain for recovery. They are not the daily path. Remote `playtest/live` updates only when Spencer asks.
