# Publish a lane worktree into a canonical playable checkout.
# Validates the COMBINED result in a temporary integration worktree first.
# Portable: no game-specific paths hardcoded. No git push / GitHub.
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$Playable,
  [Parameter(Mandatory = $true)][string]$From,
  [string]$ExpectBranch = 'local/play',
  [switch]$SkipTest,
  [switch]$SkipLint,
  [switch]$SkipBuild,
  [switch]$ForceStaleLock
)

$ErrorActionPreference = 'Stop'

function Resolve-RepoPath([string]$Path) {
  return (Resolve-Path -LiteralPath $Path).Path
}

function Resolve-GitCommonDir([string]$Repo) {
  # Prefer absolute path format (Git 2.31+); fall back for older Git / absolute Windows paths.
  $common = & git -C $Repo rev-parse --path-format=absolute --git-common-dir 2>$null
  if ($LASTEXITCODE -eq 0 -and $common) {
    $common = ($common | Out-String).Trim()
    if (Test-Path -LiteralPath $common) {
      return (Resolve-Path -LiteralPath $common).Path
    }
  }
  $common = & git -C $Repo rev-parse --git-common-dir
  if ($LASTEXITCODE -ne 0) { throw "rev-parse --git-common-dir failed for $Repo" }
  $common = ($common | Out-String).Trim()
  if ([System.IO.Path]::IsPathRooted($common)) {
    return (Resolve-Path -LiteralPath $common).Path
  }
  return (Resolve-Path -LiteralPath (Join-Path $Repo $common)).Path
}

function Get-GitOutput([string]$Repo, [string[]]$GitArgs) {
  $out = & git -C $Repo @GitArgs
  if ($LASTEXITCODE -ne 0) {
    throw "git -C $Repo $($GitArgs -join ' ') failed ($LASTEXITCODE)"
  }
  if ($null -eq $out) { return '' }
  return ($out | Out-String).Trim()
}

function Test-ProcessAlive([string]$PidText) {
  if (-not $PidText) { return $false }
  $procId = 0
  if (-not [int]::TryParse($PidText, [ref]$procId)) { return $false }
  try {
    $null = Get-Process -Id $procId -ErrorAction Stop
    return $true
  } catch {
    return $false
  }
}

$Playable = Resolve-RepoPath $Playable
$From = Resolve-RepoPath $From

if (-not (Test-Path -LiteralPath (Join-Path $Playable '.git'))) {
  Write-Host "FAIL: playable is not a git checkout: $Playable" -ForegroundColor Red
  exit 1
}
if (-not (Test-Path -LiteralPath (Join-Path $From '.git'))) {
  Write-Host "FAIL: from is not a git checkout: $From" -ForegroundColor Red
  exit 1
}

$playCommon = Resolve-GitCommonDir $Playable
$fromCommon = Resolve-GitCommonDir $From
if ($playCommon -ne $fromCommon) {
  Write-Host 'FAIL: playable and from do not share the same git directory' -ForegroundColor Red
  Write-Host "  playable: $playCommon"
  Write-Host "  from:     $fromCommon"
  exit 1
}

$lockDir = Join-Path $playCommon 'gladiator-publish.lock'
$pidFile = Join-Path $lockDir 'pid'
$lockOwned = $false
$tempWt = $null

function Remove-PublishLock {
  if ($lockOwned -and (Test-Path -LiteralPath $lockDir)) {
    Remove-Item -LiteralPath $lockDir -Force -Recurse -ErrorAction SilentlyContinue
  }
}

function Remove-TempWorktree {
  if (-not $tempWt) { return }
  if (Test-Path -LiteralPath $tempWt) {
    & git -C $tempWt merge --abort 2>$null | Out-Null
    & git -C $Playable worktree remove --force $tempWt 2>$null | Out-Null
    if (Test-Path -LiteralPath $tempWt) {
      Remove-Item -LiteralPath $tempWt -Force -Recurse -ErrorAction SilentlyContinue
    }
    & git -C $Playable worktree prune 2>$null | Out-Null
  }
}

try {
  if (Test-Path -LiteralPath $lockDir) {
    $oldPid = ''
    if (Test-Path -LiteralPath $pidFile) {
      $oldPid = (Get-Content -LiteralPath $pidFile -Raw).Trim()
    }
    $stale = -not (Test-ProcessAlive $oldPid)
    if ($stale -or $ForceStaleLock) {
      Write-Host "WARN: removing stale publish lock (pid=$(if ($oldPid) { $oldPid } else { 'unknown' }))"
      Remove-Item -LiteralPath $lockDir -Force -Recurse -ErrorAction SilentlyContinue
    } else {
      Write-Host "FAIL: publish already in progress (lock $lockDir pid=$oldPid)" -ForegroundColor Red
      Write-Host '      Re-run with -ForceStaleLock only if you are sure no other publish is running.'
      exit 1
    }
  }
  New-Item -ItemType Directory -Path $lockDir | Out-Null
  Set-Content -LiteralPath $pidFile -Value $PID -NoNewline
  $lockOwned = $true

  # Drop orphaned integration worktrees left by interrupted publishes (lock serializes).
  $wtPorcelain = & git -C $Playable worktree list --porcelain 2>$null
  if ($LASTEXITCODE -eq 0 -and $wtPorcelain) {
    foreach ($line in ($wtPorcelain | Out-String) -split "`n") {
      if ($line -match '^worktree (.+)$') {
        $wtPath = $Matches[1].Trim()
        if ($wtPath -like '*ga-publish-integ*') {
          Write-Host "WARN: removing leftover integration worktree $wtPath"
          & git -C $Playable worktree remove --force $wtPath 2>$null | Out-Null
          if (Test-Path -LiteralPath $wtPath) {
            Remove-Item -LiteralPath $wtPath -Force -Recurse -ErrorAction SilentlyContinue
          }
        }
      }
    }
    & git -C $Playable worktree prune 2>$null | Out-Null
  }

  $playDirty = Get-GitOutput $Playable @('status', '--porcelain')
  if ($playDirty) {
    Write-Host 'FAIL: playable worktree is dirty — commit/stash there first (work preserved)' -ForegroundColor Red
    & git -C $Playable status --short
    exit 1
  }
  $fromDirty = Get-GitOutput $From @('status', '--porcelain')
  if ($fromDirty) {
    Write-Host 'FAIL: lane worktree has uncommitted changes — commit before publish (work preserved)' -ForegroundColor Red
    & git -C $From status --short
    exit 1
  }

  $laneBranch = Get-GitOutput $From @('rev-parse', '--abbrev-ref', 'HEAD')
  $laneSha = Get-GitOutput $From @('rev-parse', 'HEAD')
  if ($laneBranch -eq 'HEAD') {
    Write-Host 'FAIL: lane is detached HEAD — check out a branch before publish' -ForegroundColor Red
    exit 1
  }
  $playBranch = Get-GitOutput $Playable @('rev-parse', '--abbrev-ref', 'HEAD')
  if ($playBranch -ne $ExpectBranch) {
    Write-Host "FAIL: playable is on '$playBranch' but -ExpectBranch is '$ExpectBranch'" -ForegroundColor Red
    Write-Host '      Refusing to publish into the wrong branch. Work preserved.'
    exit 1
  }

  $before = Get-GitOutput $Playable @('rev-parse', 'HEAD')
  Write-Host "publish-to-play: $laneBranch ($laneSha) → $playBranch @ $Playable"

  & git -C $Playable merge-base --is-ancestor $laneSha HEAD
  if ($LASTEXITCODE -eq 0) {
    Write-Host "OK: lane already contained in playable (noop)"
    Write-Host "playable: $before (unchanged)"
    exit 0
  }

  $tempWt = Join-Path ([System.IO.Path]::GetTempPath()) ("ga-publish-integ-" + [guid]::NewGuid().ToString('N'))
  & git -C $Playable worktree add --detach $tempWt $before
  if ($LASTEXITCODE -ne 0) { throw "failed to create integration worktree at $tempWt" }
  Write-Host "publish-to-play: integration worktree $tempWt"

  Write-Host 'publish-to-play: merging lane into integration worktree…'
  & git -C $tempWt merge --no-ff -m "publish-integ: $laneBranch into $playBranch" $laneSha
  if ($LASTEXITCODE -ne 0) {
    $conflictPaths = & git -C $tempWt diff --name-only --diff-filter=U 2>$null
    Write-Host 'FAIL: merge conflict in integration worktree — playable unchanged' -ForegroundColor Red
    Write-Host 'Conflict paths:'
    if ($conflictPaths) { $conflictPaths | ForEach-Object { Write-Host "  $_" } }
    & git -C $tempWt merge --abort 2>$null | Out-Null
    exit 1
  }

  $integSha = Get-GitOutput $tempWt @('rev-parse', 'HEAD')

  # Reuse node_modules only when package-lock (and package.json) match the source tree.
  function Test-LockfileChanged([string]$RepoA, [string]$RepoB) {
    foreach ($f in @('package-lock.json', 'package.json')) {
      $a = Join-Path $RepoA $f
      $b = Join-Path $RepoB $f
      $aExists = Test-Path -LiteralPath $a
      $bExists = Test-Path -LiteralPath $b
      if ($aExists -ne $bExists) { return $true }
      if (-not $aExists) { continue }
      if ((Get-FileHash -LiteralPath $a -Algorithm SHA256).Hash -ne (Get-FileHash -LiteralPath $b -Algorithm SHA256).Hash) {
        return $true
      }
    }
    return $false
  }

  $nm = Join-Path $tempWt 'node_modules'
  if (-not (Test-Path -LiteralPath $nm)) {
    $playNm = Join-Path $Playable 'node_modules'
    $fromNm = Join-Path $From 'node_modules'
    $reuse = $null
    if ((Test-Path -LiteralPath $playNm) -and -not (Test-LockfileChanged $tempWt $Playable)) {
      $reuse = $playNm
      Write-Host 'publish-to-play: reusing playable node_modules (junction; lockfile unchanged)'
    } elseif ((Test-Path -LiteralPath $fromNm) -and -not (Test-LockfileChanged $tempWt $From)) {
      $reuse = $fromNm
      Write-Host 'publish-to-play: reusing lane node_modules (junction; lockfile unchanged)'
    }
    if ($reuse) {
      New-Item -ItemType Junction -Path $nm -Target $reuse | Out-Null
    } else {
      Write-Host 'publish-to-play: npm ci (integration worktree; missing modules or package-lock changed)…'
      Push-Location $tempWt
      try {
        npm ci
        if ($LASTEXITCODE -ne 0) { throw "npm ci failed ($LASTEXITCODE)" }
      } finally { Pop-Location }
    }
  }

  Push-Location $tempWt
  try {
    if (-not $SkipTest) {
      Write-Host 'publish-to-play: npm test (combined)…'
      npm test
      if ($LASTEXITCODE -ne 0) { throw "npm test failed ($LASTEXITCODE)" }
    }
    if (-not $SkipLint) {
      Write-Host 'publish-to-play: npm run lint (combined)…'
      npm run lint
      if ($LASTEXITCODE -ne 0) { throw "npm run lint failed ($LASTEXITCODE)" }
    }
    if (-not $SkipBuild) {
      Write-Host 'publish-to-play: npm run build (combined)…'
      npm run build
      if ($LASTEXITCODE -ne 0) { throw "npm run build failed ($LASTEXITCODE)" }
    }
  } finally {
    Pop-Location
  }

  $playDirty2 = Get-GitOutput $Playable @('status', '--porcelain')
  if ($playDirty2) {
    Write-Host 'FAIL: playable became dirty during validation — refusing update (work preserved)' -ForegroundColor Red
    & git -C $Playable status --short
    exit 1
  }
  $now = Get-GitOutput $Playable @('rev-parse', 'HEAD')
  if ($now -ne $before) {
    Write-Host "FAIL: playable HEAD moved during publish ($before → $now) — refusing update" -ForegroundColor Red
    exit 1
  }

  Write-Host "publish-to-play: fast-forward playable to validated $integSha…"
  & git -C $Playable merge --ff-only $integSha
  if ($LASTEXITCODE -ne 0) {
    Write-Host 'FAIL: playable fast-forward failed — playable left at previous tip' -ForegroundColor Red
    exit 1
  }

  $after = Get-GitOutput $Playable @('rev-parse', 'HEAD')
  Write-Host "OK: published $laneBranch → $playBranch"
  Write-Host "playable: $before → $after"
  Write-Host 'Refresh the Vite playable browser if HMR did not pick up changes.'
  exit 0
}
catch {
  # Ensure merge abort / cleanup happen even when Stop would otherwise unwind early.
  Write-Host "FAIL: $($_.Exception.Message)" -ForegroundColor Red
  if ($tempWt -and (Test-Path -LiteralPath $tempWt)) {
    $conflictPaths = & git -C $tempWt diff --name-only --diff-filter=U 2>$null
    if ($conflictPaths) {
      Write-Host 'Conflict paths:'
      $conflictPaths | ForEach-Object { Write-Host "  $_" }
    }
    & git -C $tempWt merge --abort 2>$null | Out-Null
  }
  exit 1
}
finally {
  Remove-TempWorktree
  Remove-PublishLock
}
