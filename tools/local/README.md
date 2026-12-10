# Local publish helpers (portable)

| Script | Role |
| --- | --- |
| `start-playable.ps1` | Start/reuse the game on **5174** and open that tab. `-WithLanes` also starts the old lane servers. `-PlayableOnly` is accepted and is the default. |
| `sync-lane.ps1` | Task-start sync: FF/merge `local/play` into a clean lane; never discard WIP |
| `publish-to-play.sh` / `.ps1` | Combined-validate then FF playable (no GitHub); optional `-Commit` / `--commit` |
| `setup-local-play.ps1` | Windows: create/reuse `local/play` + lane worktrees safely |
| `bootstrap-canonical.ps1` | Clone/reuse `C:\GameDevelopment\Gladiator-Arena` + run setup |
| `open-lane-folders.ps1` | Open gameplay/cards/ui/components worktrees in Cursor |
| `inventory-checkouts.ps1` | Read-only compare of candidate playable paths |

## Everyday

The desktop shortcut starts 5174 only. Agents edit the playable checkout. Say **save it** to commit that feature and back up `local/play`. Full test, lint, and build run at that checkpoint when other unfinished work does not block them. `known-good` advances only after that combined validation.

## Lane publish (recovery only)

Not used for everyday work. Lock → temp integration worktree → merge approved SHA → test+lint+build → FF playable.

- `-Commit <sha>` / `--commit`: publish that commit; dirty later WIP allowed and excluded.
- Lock busy: clear who/since/from message; optional `-WaitLockMinutes` / `--wait-lock-minutes`; agents tell Spencer once (no retry loops).
- Timings: `.local-dev/publish.log` + SUMMARY line.
- Playable untouched on conflict or validation failure. Stale locks: dead PID auto-cleared; leftover `ga-publish-integ*` pruned; `-ForceStaleLock` if needed.

Default playable branch: `local/play`.
