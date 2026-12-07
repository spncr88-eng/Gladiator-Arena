# Local publish helpers (portable)

Game-agnostic integration into one playable Git checkout. No GitHub operations.

| Script | Platform |
| --- | --- |
| `publish-to-play.sh` | bash (macOS/Linux/cloud) |
| `publish-to-play.ps1` | Windows PowerShell |

## Usage

```bash
./tools/local/publish-to-play.sh --playable <playable-root> --from <lane-worktree>
```

```powershell
pwsh -File tools/local/publish-to-play.ps1 -Playable <playable-root> -From <lane-worktree>
```

Flags: `--skip-test` / `-SkipTest`, `--skip-lint` / `-SkipLint` (avoid unless Spencer allows).

## Requirements

- `--from` must be a Git worktree/branch with a clean index after you commit (uncommitted changes are refused).
- `--playable` must be clean and on the intended playable branch (e.g. `local/play`).
- Same repository (shared `.git`).

## Pilot sketch

1. Playable worktree on `local/play` at known-good tip.
2. Two lane worktrees; each commits a distinct harmless file under `tools/local/pilot/`.
3. Publish each; confirm both files exist in playable.
4. Remove worktrees and delete pilot branches — keep GitHub history intact.
