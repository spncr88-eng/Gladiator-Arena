# Historical lane helper. Everyday work edits the playable checkout directly.
# Sync a lane worktree with local/play. Never discards uncommitted work. No GitHub.
[CmdletBinding()]
param(
  [string]$Lane = (Get-Location).Path,
  [string]$Playable = 'C:\GameDevelopment\Gladiator-Arena',
  [string]$PlayBranch = 'local/play'
)

$ErrorActionPreference = 'Stop'

function Resolve-RepoPath([string]$Path) {
  return (Resolve-Path -LiteralPath $Path).Path
}

function Get-GitOutput([string]$Repo, [string[]]$GitArgs) {
  $out = & git -C $Repo @GitArgs
  if ($LASTEXITCODE -ne 0) {
    throw "git -C $Repo $($GitArgs -join ' ') failed ($LASTEXITCODE)"
  }
  if ($null -eq $out) { return '' }
  return ($out | Out-String).Trim()
}

$Lane = Resolve-RepoPath $Lane
$Playable = Resolve-RepoPath $Playable

if (-not (Test-Path -LiteralPath (Join-Path $Lane '.git'))) {
  Write-Host "FAIL: lane is not a git checkout: $Lane" -ForegroundColor Red
  exit 1
}
if (-not (Test-Path -LiteralPath (Join-Path $Playable '.git'))) {
  Write-Host "FAIL: playable is not a git checkout: $Playable" -ForegroundColor Red
  exit 1
}

$laneBranch = Get-GitOutput $Lane @('rev-parse', '--abbrev-ref', 'HEAD')
$playBranch = Get-GitOutput $Playable @('rev-parse', '--abbrev-ref', 'HEAD')
if ($playBranch -ne $PlayBranch) {
  Write-Host "FAIL: playable is on '$playBranch' (expected $PlayBranch)" -ForegroundColor Red
  exit 1
}

$playSha = Get-GitOutput $Playable @('rev-parse', 'HEAD')
$laneSha = Get-GitOutput $Lane @('rev-parse', 'HEAD')
$dirty = Get-GitOutput $Lane @('status', '--porcelain')

Write-Host "sync-lane: $laneBranch @ $Lane"
Write-Host "  playable: $PlayBranch @ $playSha"

if ($dirty) {
  Write-Host 'SKIP: lane has uncommitted work — leaving tree untouched' -ForegroundColor Yellow
  & git -C $Lane status --short
  Write-Host '  Tell Spencer the lane was not synced; finish/discard WIP or sync later when clean.'
  exit 2
}

& git -C $Lane merge-base --is-ancestor $playSha HEAD
if ($LASTEXITCODE -eq 0) {
  Write-Host "OK: lane already contains playable tip ($playSha)"
  exit 0
}

& git -C $Lane merge-base --is-ancestor HEAD $playSha
if ($LASTEXITCODE -eq 0) {
  Write-Host "sync-lane: fast-forward $laneBranch → $playSha…"
  & git -C $Lane merge --ff-only $playSha
  if ($LASTEXITCODE -ne 0) {
    Write-Host 'FAIL: fast-forward failed — lane unchanged' -ForegroundColor Red
    exit 1
  }
  $after = Get-GitOutput $Lane @('rev-parse', 'HEAD')
  Write-Host "OK: fast-forwarded $laneSha → $after"
  exit 0
}

Write-Host "sync-lane: merging playable into $laneBranch (lane has unique commits)…"
& git -C $Lane merge --no-edit $playSha
if ($LASTEXITCODE -ne 0) {
  $conflictPaths = & git -C $Lane diff --name-only --diff-filter=U 2>$null
  Write-Host 'FAIL: merge conflict — aborting; lane restored to pre-merge state intent' -ForegroundColor Red
  Write-Host 'Conflict paths:'
  if ($conflictPaths) { $conflictPaths | ForEach-Object { Write-Host "  $_" } }
  & git -C $Lane merge --abort 2>$null | Out-Null
  Write-Host '  Report to Spencer; do not reset over work. Resolve in-lane or ask for help.'
  exit 1
}

$after = Get-GitOutput $Lane @('rev-parse', 'HEAD')
Write-Host "OK: merged playable into lane → $after"
exit 0
