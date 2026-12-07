# Publish a lane worktree branch into a canonical playable checkout.
# Portable: no game-specific paths hardcoded. No git push / GitHub.
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$Playable,
  [Parameter(Mandatory = $true)][string]$From,
  [switch]$SkipTest,
  [switch]$SkipLint
)

$ErrorActionPreference = 'Stop'

function Resolve-RepoPath([string]$Path) {
  return (Resolve-Path -LiteralPath $Path).Path
}

$Playable = Resolve-RepoPath $Playable
$From = Resolve-RepoPath $From

function Invoke-Git([string]$Repo, [string[]]$GitArgs) {
  & git -C $Repo @GitArgs
  if ($LASTEXITCODE -ne 0) {
    throw "git -C $Repo $($GitArgs -join ' ') failed ($LASTEXITCODE)"
  }
}

function Get-GitOutput([string]$Repo, [string[]]$GitArgs) {
  $out = & git -C $Repo @GitArgs
  if ($LASTEXITCODE -ne 0) {
    throw "git -C $Repo $($GitArgs -join ' ') failed ($LASTEXITCODE)"
  }
  return ($out | Out-String).Trim()
}

$playCommon = Get-GitOutput $Playable @('rev-parse', '--git-common-dir')
$fromCommon = Get-GitOutput $From @('rev-parse', '--git-common-dir')
$playCommon = (Resolve-Path -LiteralPath (Join-Path $Playable $playCommon)).Path
$fromCommon = (Resolve-Path -LiteralPath (Join-Path $From $fromCommon)).Path
if ($playCommon -ne $fromCommon) {
  Write-Error "FAIL: playable and from do not share the same git directory"
  exit 1
}

$lockDir = Join-Path $playCommon 'gladiator-publish.lock'
if (Test-Path -LiteralPath $lockDir) {
  Write-Error "FAIL: publish already in progress (lock $lockDir)"
  exit 1
}
New-Item -ItemType Directory -Path $lockDir | Out-Null
try {
  $playDirty = Get-GitOutput $Playable @('status', '--porcelain')
  if ($playDirty) {
    Write-Error "FAIL: playable worktree is dirty — commit/stash there first"
    Invoke-Git $Playable @('status', '--short')
    exit 1
  }
  $fromDirty = Get-GitOutput $From @('status', '--porcelain')
  if ($fromDirty) {
    Write-Error "FAIL: lane worktree has uncommitted changes — commit before publish"
    Invoke-Git $From @('status', '--short')
    exit 1
  }

  $laneBranch = Get-GitOutput $From @('rev-parse', '--abbrev-ref', 'HEAD')
  $laneSha = Get-GitOutput $From @('rev-parse', 'HEAD')
  if ($laneBranch -eq 'HEAD') {
    Write-Error "FAIL: lane is detached HEAD — check out a branch before publish"
    exit 1
  }
  $playBranch = Get-GitOutput $Playable @('rev-parse', '--abbrev-ref', 'HEAD')
  Write-Host "publish-to-play: $laneBranch ($laneSha) → playable $playBranch @ $Playable"

  Push-Location $From
  try {
    if (-not $SkipTest) {
      Write-Host 'publish-to-play: npm test (in lane)…'
      npm test
      if ($LASTEXITCODE -ne 0) { throw "npm test failed ($LASTEXITCODE)" }
    }
    if (-not $SkipLint) {
      Write-Host 'publish-to-play: npm run lint (in lane)…'
      npm run lint
      if ($LASTEXITCODE -ne 0) { throw "npm run lint failed ($LASTEXITCODE)" }
    }
  }
  finally {
    Pop-Location
  }

  $before = Get-GitOutput $Playable @('rev-parse', 'HEAD')
  & git -C $Playable merge-base --is-ancestor $laneSha HEAD
  if ($LASTEXITCODE -eq 0) {
    Write-Host "OK: lane $laneBranch already contained in playable (noop)"
    Write-Host "playable: $before (unchanged)"
    exit 0
  }

  Write-Host "publish-to-play: merging $laneBranch into $playBranch…"
  & git -C $Playable merge --no-ff -m "publish: merge $laneBranch into $playBranch" $laneSha
  if ($LASTEXITCODE -ne 0) {
    Write-Error 'FAIL: merge conflict — aborted'
    & git -C $Playable merge --abort 2>$null
    & git -C $Playable diff --name-only --diff-filter=U
    exit 1
  }
  $after = Get-GitOutput $Playable @('rev-parse', 'HEAD')
  Write-Host "OK: published $laneBranch → $playBranch"
  Write-Host "playable: $before → $after"
  Write-Host 'Refresh the Vite playable browser if HMR did not pick up changes.'
}
finally {
  Remove-Item -LiteralPath $lockDir -Force -Recurse -ErrorAction SilentlyContinue
}
