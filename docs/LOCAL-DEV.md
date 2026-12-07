# Local-first development (portable)

Game-agnostic ritual. Examples use Gladiator Arena paths; the **publish script** takes explicit `--playable` / `--from` paths so another game can reuse it unchanged.

## Goals

- Specialty chats work in **isolated Git worktrees**.
- When ready, an agent runs **one publish script** into a single playable checkout.
- Vite HMR / refresh shows the result.
- **No GitHub push/PR required** for routine local iteration.
- Cloud `playtest/live` + Live Host remain the **fallback** until local is proven.

## Layout (example — Gladiator Arena on SpencerPC)

Pick **one** canonical clone (do not run two writers on both `Projects` paths):

```
<PLAYABLE>/          → branch local/play   (Vite serves this)
<WT>/gameplay/       → lane worktree
<WT>/cards/          → lane worktree
```

Create worktrees from the playable tip:

```bash
git fetch origin
git checkout -B local/play origin/playtest/live   # or continue local/play
git worktree add ../Gladiator-Arena-wt/gameplay -b lane/gameplay-<topic>
git worktree add ../Gladiator-Arena-wt/cards -b lane/cards-<topic>
```

Optional: `.cursor/worktrees.json` runs `npm ci` when Cursor creates worktrees.

## Publish (no GitHub)

From the lane worktree (or any cwd), after your changes are committed on the lane branch:

```bash
# Unix / cloud
./tools/local/publish-to-play.sh --playable /path/to/PLAYABLE --from /path/to/lane-worktree

# Windows PowerShell
pwsh -File tools/local/publish-to-play.ps1 -Playable 'C:\Users\spncr\Projects\Gladiator-Arena' -From 'C:\Users\spncr\Projects\Gladiator-Arena-wt\gameplay'
```

The script:

1. Takes an exclusive lock under the playable `.git/`
2. Refuses a dirty playable tree
3. Runs `npm test` + `npm run lint` in `--from` (skip with `--skip-test` / `--skip-lint` only when Spencer allows)
4. Merges the lane branch into playable (`git merge --no-ff`)
5. On conflict: aborts, prints paths, non-zero exit
6. On success: Vite watching playable picks up files

**No** `git push` in the hot path. Backup/release: occasional push of `local/play` → `origin/playtest/live` (or a backup branch) when Spencer asks.

## Agent standing orders (local-first)

1. Message specialty chats directly — no coordinator required for routine work.
2. Work only in your worktree; never edit playable files in place for lane work.
3. Before a new task: merge/rebase onto current playable tip **when Spencer starts the task** (no autonomous polling).
4. When done: commit locally → run publish script → report success/failure.
5. Do not open GitHub PRs for routine local publishes unless asked.
6. Do not wake Live Host / subscriptions for local iteration.

## Cloud fallback

- Public playtest: Project `docs/playtest-link.md` + `tools/playtest/*` on Live Host.
- Prefer keeping that host running until Spencer confirms local Vite + publish is enough.
- Release path can still PR into `playtest/live` when promoting off the machine.

## Pilot (reversible)

See `tools/local/README.md`. Two throwaway lane worktrees publish harmless markers into a disposable `local/play` worktree, then worktrees/branches are removed. Does not delete historical GitHub branches or Project media.

## Multi-game

Shells/collections/publish ritual: [`SOURCE-OF-TRUTH.md`](SOURCE-OF-TRUTH.md). Do not restructure this repo solely for a future title.
