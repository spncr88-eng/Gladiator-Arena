# Local publish helpers (portable)

| Script | Role |
| --- | --- |
| `start-playable.ps1` | Start/reuse Vite on 5174 + lane 5175/5181/5182/5183; open **one** tab (5174). `-OpenLanes` also opens lane tabs; `-PlayableOnly` starts 5174 only. `-PreferredPort` accepted but ignored (stale Desktop wrappers). |
| `sync-lane.ps1` | Task-start sync: FF/merge `local/play` into a clean lane; never discard WIP |
| `publish-to-play.sh` / `.ps1` | Combined-validate then FF playable (no GitHub); optional `-Commit` / `--commit` |
| `setup-local-play.ps1` | Windows: create/reuse `local/play` + lane worktrees safely |
| `bootstrap-canonical.ps1` | Clone/reuse `C:\GameDevelopment\Gladiator-Arena` + run setup |
| `open-lane-folders.ps1` | Open gameplay/cards/ui/components worktrees in Cursor |
| `inventory-checkouts.ps1` | Read-only compare of candidate playable paths |

## Preview-first

Lane agents show Spencer the lane preview ASAP. Publish only after explicit approve / “ship it” / “publish”. Full test+lint+build runs **inside** publish only.

## Publish flow

Lock → temp integration worktree → merge approved SHA → test+lint+build → FF playable.

- `-Commit <sha>` / `--commit`: publish that commit; dirty later WIP allowed and excluded.
- Lock busy: clear who/since/from message; optional `-WaitLockMinutes` / `--wait-lock-minutes`; agents tell Spencer once (no retry loops).
- Timings: `.local-dev/publish.log` + SUMMARY line.
- Playable untouched on conflict or validation failure. Stale locks: dead PID auto-cleared; leftover `ga-publish-integ*` pruned; `-ForceStaleLock` if needed.

Default playable branch: `local/play`.
