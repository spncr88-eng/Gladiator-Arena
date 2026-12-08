# Local-first development (portable)

Game-agnostic ritual. Examples use Gladiator Arena paths; scripts take explicit `--playable` / `--from` (or `-Playable` / `-From`) so another game can reuse them unchanged.

## Goals

- Specialty chats work in **isolated Git worktrees**.
- When ready, an agent runs **one publish script** that validates the **combined** result, then updates playable.
- Vite HMR / refresh shows the result.
- **No GitHub push/PR required** for routine local iteration.
- Cloud `playtest/live` + Live Host remain the **fallback** until local is proven.

## One-shot Windows setup (preferred)

Recommended canonical path (outside OneDrive):

```powershell
# From any existing clone that already has tools/local (or after git clone to GameDevelopment):
pwsh -File tools/local/bootstrap-canonical.ps1
# → C:\GameDevelopment\Gladiator-Arena (playable) + C:\GameDevelopment\Gladiator-Arena-wt\{gameplay,cards,ui}
```

Or from an existing Gladiator clone (pick **one** canonical path):

```powershell
cd C:\Users\spncr\Projects\Gladiator-Arena
git fetch origin playtest/live
# Ensure tooling tip is present (after #80 / harden PR):
git merge --ff-only origin/playtest/live   # only if your current branch can FF; never reset local/play with unpublished work
pwsh -File tools/local/setup-local-play.ps1 -Playable (Get-Location)
```

`setup-local-play.ps1`:

- Refuses a dirty playable tree (preserves work).
- Creates `local/play` from `origin/playtest/live` **only if missing**.
- If `local/play` already exists with unique commits → **checks it out as-is** (no reset).
- If `local/play` is a behind ancestor → **fast-forward only**.
- Ensures `node_modules` (npm ci only when missing).
- Adds worktrees under `..\Gladiator-Arena-wt\gameplay`, `cards`, and `ui`.

## Start the game (Spencer — non-AI)

Double-click **`Start Gladiator Arena`** on the Desktop, or:

```powershell
pwsh -File C:\GameDevelopment\Gladiator-Arena\tools\local\start-playable.ps1
# Reuses an already-running Vite; otherwise starts one and opens the browser.
```

Open specialty folders in Cursor (Agent Window):

```powershell
pwsh -File C:\GameDevelopment\Gladiator-Arena\tools\local\open-lane-folders.ps1
# → gameplay + cards + ui worktrees (start one Agent chat in each window if needed)
```

Wrappers also live under `C:\GameDevelopment\Start-Gladiator-Arena.cmd` and `Open-Lane-Chats.cmd`.

## Publish (no GitHub)

Lane agents **auto-publish** when a task is finished (see `.cursor/rules/local-lane-publish.mdc`). Manual:

```powershell
pwsh -File tools/local/publish-to-play.ps1 `
  -Playable 'C:\GameDevelopment\Gladiator-Arena' `
  -From 'C:\GameDevelopment\Gladiator-Arena-wt\gameplay'
```

```bash
./tools/local/publish-to-play.sh --playable /path/to/PLAYABLE --from /path/to/lane-worktree
```

### What the publish script does

1. Exclusive lock (PID file); stale locks removed if owner PID is dead (`--force-stale-lock` / `-ForceStaleLock` if needed).
2. Requires playable on `--expect-branch` / `-ExpectBranch` (default **`local/play`**).
3. Requires clean playable + committed lane (never discards uncommitted work).
4. Creates a **temporary integration worktree** at playable HEAD; merges the lane **there**.
5. On conflict: lists paths, aborts merge in the temp tree, **playable unchanged**.
6. Runs **`npm test`**, **`npm run lint`**, **`npm run build`** once on the **combined** tree (reuses existing `node_modules` via symlink/junction when possible).
7. On validation failure: removes temp worktree; **playable unchanged**; lane commits preserved.
8. On success: **fast-forward** playable to the validated tip.

Skip flags (Spencer only): `--skip-test` / `--skip-lint` / `--skip-build`.

## Agent standing orders (local-first)

1. Message specialty chats directly — no coordinator for routine work.
2. Edit only your worktree; when the task is finished, **commit + run `publish-to-play`** (see `.cursor/rules/local-lane-publish.mdc`) — do not wait for Spencer to ask.
3. When Spencer starts a new task, update the lane from playable tip first (no autonomous polling).
4. No routine GitHub PRs; no Live Host wake for local iteration.

## Cloud fallback

Keep Live Host + Quick Tunnel until local Vite + publish is proven. See Project `docs/playtest-link.md`.

## Multi-game

See [`SOURCE-OF-TRUTH.md`](SOURCE-OF-TRUTH.md). Studio shells stay collection-based; do not restructure for hypothetical titles.
