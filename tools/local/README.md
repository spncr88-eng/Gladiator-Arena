# Local publish helpers (portable)

| Script | Role |
| --- | --- |
| `publish-to-play.sh` / `.ps1` | Combined-validate then FF playable (no GitHub) |
| `setup-local-play.ps1` | Windows: create/reuse `local/play` + lane worktrees safely (FF when behind; never reset ahead/diverged) |
| `bootstrap-canonical.ps1` | Clone/reuse `C:\GameDevelopment\Gladiator-Arena` + run setup |
| `start-playable.ps1` | Start or reuse Vite + open browser |
| `open-lane-folders.ps1` | Open gameplay/cards/ui worktrees in Cursor |
| `inventory-checkouts.ps1` | Read-only compare of candidate playable paths |

## Publish flow

Temp integration worktree → merge lane → test+lint+build → FF playable.

Playable stays untouched on conflict or validation failure. Stale locks: dead PID auto-cleared; leftover `ga-publish-integ*` worktrees pruned on next publish; `-ForceStaleLock` / `--force-stale-lock` if needed.

Default playable branch: `local/play` (`-ExpectBranch` / `--expect-branch`).

## Efficiency

- Validation runs **once** on the combined tree (not again on the lane alone).
- Reuses playable/lane `node_modules` via symlink (Unix) or junction (Windows) only when `package-lock.json` / `package.json` match the combined tip.
- `npm ci` when modules are missing or package files changed.
- Exclusive publish lock rejects concurrent publishers (second waits/fails with clear message; stale dead-PID locks auto-clear).
