# Local-first development (portable)

Preview-first ritual for SpencerPC. Scripts take explicit `-Playable` / `-From` (or `--playable` / `--from`).

## How Spencer uses this

1. Double-click **Start Gladiator Arena** (or run `tools/local/start-playable.ps1`) — starts/reuses Vite on **5174/5175/5181/5182/5183** and opens **one** tab (playable **5174**). Lane URLs are printed; use `-OpenLanes` if you want those tabs too.
2. Ask a lane chat for a change. Agent edits in that worktree; open the **lane** preview URL (HMR) when you want to test it.
3. Iterate until happy. Say **publish** / **ship it** / approve to land into playable **5174**. Say **discard** to drop WIP in the lane (`git restore` / reset unpublished commits — agent helps).
4. If publish is locked or fails: agent tells you once; playable stays safe; retry once when free.

## Ports

| Port | What | Label |
| --- | --- | --- |
| **5174** | Playable (`local/play`) — approved combined | `PLAYABLE 5174` |
| **5175** | Gameplay lane preview | `GAMEPLAY 5175 (preview)` |
| **5181** | Cards lane preview | `CARDS 5181 (preview)` |
| **5182** | UI lane preview | `UI 5182 (preview)` |
| **5183** | Components lane preview | `COMPONENTS 5183 (preview)` |

All bind **127.0.0.1** with **strictPort** (fail loudly if taken). Leave **5180** / **5200** / **5201+cloudflared** alone (other labs / Live Host).

## Goals

- Specialty chats work in **isolated Git worktrees**.
- Spencer sees changes on the **lane preview ASAP** (no publish required to test).
- Publish validates the **combined** result once, then fast-forwards playable.
- **No GitHub PR** for routine local iteration; successful publish auto-backs up to `backup/local-play` in the background.
- Cloud `playtest/live` + Live Host = **fallback only** (not for local iteration; Spencer-explicit to update).

## One-shot Windows setup

```powershell
pwsh -File tools/local/bootstrap-canonical.ps1
# → C:\GameDevelopment\Gladiator-Arena (playable) + ...\Gladiator-Arena-wt\{gameplay,cards,ui,components}
```

`setup-local-play.ps1` refuses a dirty playable, creates/reuses `local/play` without resetting unique commits, FF when behind, adds lane worktrees.

## Start previews

```powershell
pwsh -File C:\GameDevelopment\Gladiator-Arena\tools\local\start-playable.ps1
# Idempotent: skips ports already serving; opens playable 5174 only.
# -OpenLanes → also open 5175/5181/5182/5183
# -PlayableOnly → start/open 5174 only (no lane servers)
# -NoBrowser → start servers; log would-open URLs without launching
```

Open specialty Cursor windows:

```powershell
pwsh -File C:\GameDevelopment\Gladiator-Arena\tools\local\open-lane-folders.ps1
```

## Sync lane (task start)

```powershell
pwsh -File tools/local/sync-lane.ps1 -Lane (Get-Location) -Playable C:\GameDevelopment\Gladiator-Arena
```

Clean → FF/merge `local/play`. Dirty → leave alone + report. Never reset over work. Conflicts abort + report.

## Publish (only when Spencer approves)

```powershell
pwsh -File tools/local/publish-to-play.ps1 `
  -Playable 'C:\GameDevelopment\Gladiator-Arena' `
  -From 'C:\GameDevelopment\Gladiator-Arena-wt\gameplay' `
  -Commit '<approved-sha>'
```

Agents should start publish in the **background** and keep chatting. Full validation lives **inside** this script only.

### What publish does

1. Exclusive lock (PID + meta: who/since/from). Busy → clear message; optional `-WaitLockMinutes N`; no agent retry loops.
2. Playable must be on `local/play`, clean.
3. Lane: committed tip, or `-Commit <sha>` (allows uncommitted later WIP to stay out of the publish).
4. Temp integration worktree at playable HEAD; merge the approved SHA there.
5. Conflict / validation failure → playable unchanged; lane preserved.
6. `npm test` + `npm run lint` + `npm run build` on the combined tree.
7. Fast-forward playable. Stage timings → `.local-dev/publish.log` + summary line.

Skip flags (Spencer only): `-SkipTest` / `-SkipLint` / `-SkipBuild`.

### Approve with mid-flight WIP

Commit only approved paths, leave other edits unstaged, publish with `-Commit <that-sha>`. Later edits keep hot-reloading in the lane preview.

## GitHub backup (`backup/local-play`)

After each **successful** publish (post fast-forward only), publish spawns a **detached** background push of `local/play` → `origin backup/local-play`. It never blocks or fails the publish; offline/auth errors are logged only. Never force-pushes. **Never** pushes `playtest/live` — that tip updates only when Spencer explicitly asks (manual, separate action).

| Check | Command / path |
| --- | --- |
| Last backup status | `C:\GameDevelopment\Gladiator-Arena\.local-dev\backup-last.txt` (also appended to `.local-dev\publish.log`; next publish prints `last backup: …`) |
| Manual push | `pwsh -File tools/local/push-backup-local-play.ps1 -Playable C:\GameDevelopment\Gladiator-Arena` |
| Confirm remote tip | `git ls-remote origin refs/heads/backup/local-play` |

Agents do nothing extra for backups — publish already handles it.

## Agent standing orders

1. Message specialty chats directly.
2. **Preview-first** — lane Vite ASAP; publish only on explicit approve / “ship it” / “publish”.
3. New task → `sync-lane.ps1` first.
4. No routine GitHub PRs; no Live Host wake for local iteration. Agents do nothing extra for `backup/local-play` (automatic after publish).

## Cloud fallback

Keep Live Host + Quick Tunnel until you choose otherwise. See Project `docs/playtest-link.md`. Do **not** use the PR → `playtest/live` path for day-to-day local work. Updating `playtest/live` is Spencer-explicit only.

## Multi-game

See [`SOURCE-OF-TRUTH.md`](SOURCE-OF-TRUTH.md).
