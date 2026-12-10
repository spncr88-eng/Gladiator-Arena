# Historical lane helper. Everyday work is already in the playable checkout.
# Publish a lane worktree into a canonical playable checkout.
# Validates the COMBINED result in a temporary integration worktree first.
# Portable: no game-specific paths hardcoded.
# After a successful fast-forward only: spawns a DETACHED background push of
# local/play → origin backup/local-play (never blocks; never pushes playtest/live).
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$Playable,
  [Parameter(Mandatory = $true)][string]$From,
  [string]$ExpectBranch = 'local/play',
  # Explicit approved commit to publish. Prefer this when the lane has later WIP;
  # dirty working tree is allowed only when -Commit is set.
  [string]$Commit = '',
  [switch]$SkipTest,
  [switch]$SkipLint,
  [switch]$SkipBuild,
  [switch]$ForceStaleLock,
  # Optional short wait for an active lock (minutes). 0 = fail immediately.
  [int]$WaitLockMinutes = 0
)

$ErrorActionPreference = 'Stop'

function Resolve-RepoPath([string]$Path) {
  return (Resolve-Path -LiteralPath $Path).Path
}

function Resolve-GitCommonDir([string]$Repo) {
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

function Get-PublishLogPath([string]$PlayablePath) {
  $dir = Join-Path $PlayablePath '.local-dev'
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  return (Join-Path $dir 'publish.log')
}

$script:PublishLogFile = $null
$script:StageTimes = [ordered]@{}
$script:PublishStarted = Get-Date

function Write-PublishLog([string]$Message) {
  $line = '{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message
  Write-Host $Message
  if ($script:PublishLogFile) {
    try { Add-Content -LiteralPath $script:PublishLogFile -Value $line -Encoding UTF8 } catch { }
  }
}

function Invoke-LoggedNpm([string]$Stage, [string]$NpmCommand) {
  $logDir = if ($script:PublishLogFile) { Split-Path -Parent $script:PublishLogFile } else { Join-Path $Playable '.local-dev' }
  New-Item -ItemType Directory -Force -Path $logDir | Out-Null
  $sidecar = Join-Path $logDir ("publish-{0}.txt" -f $Stage)
  Write-PublishLog ("publish-to-play: {0}… full log {1}" -f $NpmCommand, $sidecar)
  # cmd capture keeps npm stderr from becoming a PowerShell terminating error
  # and retains the compiler/test output that previously vanished from publish.log.
  cmd.exe /c "$NpmCommand > `"$sidecar`" 2>&1"
  $code = $LASTEXITCODE
  if (Test-Path -LiteralPath $sidecar) {
    Get-Content -LiteralPath $sidecar | ForEach-Object { Write-Host $_ }
    if ($code -ne 0) {
      Write-PublishLog ("----- {0} FAILED (exit {1}); last 80 lines -----" -f $Stage, $code)
      Get-Content -LiteralPath $sidecar -Tail 80 | ForEach-Object { Write-PublishLog $_ }
    }
  } elseif ($code -ne 0) {
    Write-PublishLog ("----- {0} FAILED (exit {1}); no output captured -----" -f $Stage, $code)
  }
  if ($code -ne 0) { throw "$NpmCommand failed ($code). Full log: $sidecar" }
}

function Start-PublishStage([string]$Name) {
  $script:StageTimes[$Name] = @{ Start = Get-Date; Ms = $null }
  Write-PublishLog "publish-to-play: stage begin [$Name]"
}

function Complete-PublishStage([string]$Name) {
  if (-not $script:StageTimes.Contains($Name)) { return }
  $started = $script:StageTimes[$Name].Start
  $ms = [int]((Get-Date) - $started).TotalMilliseconds
  $script:StageTimes[$Name].Ms = $ms
  Write-PublishLog ("publish-to-play: stage end   [{0}] {1}ms" -f $Name, $ms)
}

function Write-PublishSummary([string]$Result) {
  $totalMs = [int]((Get-Date) - $script:PublishStarted).TotalMilliseconds
  $parts = @()
  foreach ($k in $script:StageTimes.Keys) {
    $ms = $script:StageTimes[$k].Ms
    if ($null -eq $ms) { $ms = '?' }
    $parts += "${k}=${ms}ms"
  }
  $parts += "total=${totalMs}ms"
  $summary = "publish-to-play SUMMARY [$Result]: " + ($parts -join ', ')
  Write-PublishLog $summary
}

function Show-LastBackupStatus {
  $statusFile = Join-Path $Playable '.local-dev\backup-last.txt'
  if (Test-Path -LiteralPath $statusFile) {
    $last = (Get-Content -LiteralPath $statusFile -Raw -ErrorAction SilentlyContinue)
    if ($last) {
      Write-PublishLog ("last backup: " + $last.Trim())
      return
    }
  }
  Write-PublishLog 'last backup: (none yet)'
}

function Start-BackupPushDetached {
  $helper = Join-Path $PSScriptRoot 'push-backup-local-play.ps1'
  if (-not (Test-Path -LiteralPath $helper)) {
    Write-PublishLog "WARN: backup helper missing ($helper) — skipping detached backup push"
    return
  }
  Show-LastBackupStatus
  Write-PublishLog 'publish-to-play: spawning detached backup push → origin backup/local-play (non-blocking)'
  try {
    $pwshCmd = Get-Command pwsh -ErrorAction SilentlyContinue
    if ($pwshCmd) { $pwsh = $pwshCmd.Source }
    else { $pwsh = (Get-Command powershell -ErrorAction Stop).Source }
    Start-Process -FilePath $pwsh -ArgumentList @(
      '-NoProfile', '-WindowStyle', 'Hidden',
      '-File', $helper,
      '-Playable', $Playable
    ) -WindowStyle Hidden | Out-Null
  } catch {
    Write-PublishLog ("WARN: failed to spawn backup push (publish still OK): " + $_.Exception.Message)
  }
}

$Playable = Resolve-RepoPath $Playable
$From = Resolve-RepoPath $From
$script:PublishLogFile = Get-PublishLogPath $Playable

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
$metaFile = Join-Path $lockDir 'meta.json'
$script:lockOwned = $false
$tempWt = $null

function Remove-PublishLock {
  if ($script:lockOwned -and (Test-Path -LiteralPath $lockDir)) {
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

function Show-ActiveLockMessage {
  $oldPid = ''
  $since = ''
  $fromLane = ''
  $user = ''
  if (Test-Path -LiteralPath $pidFile) {
    $oldPid = (Get-Content -LiteralPath $pidFile -Raw).Trim()
  }
  if (Test-Path -LiteralPath $metaFile) {
    try {
      $meta = Get-Content -LiteralPath $metaFile -Raw | ConvertFrom-Json
      $since = [string]$meta.since
      $fromLane = [string]$meta.from
      $user = [string]$meta.user
    } catch { }
  }
  $ageText = ''
  if ($since) {
    try {
      $startedAt = [datetime]::Parse($since)
      $mins = [int]((Get-Date) - $startedAt).TotalMinutes
      $ageText = " running ~${mins}m"
      # Rough ETA: typical full validate historically ~1–15m; say "often finishes within ~15m of start"
      $ageText += ' (often finishes within ~15m of start)'
    } catch { }
  }
  Write-Host "FAIL: publish already in progress (lock $lockDir)" -ForegroundColor Red
  Write-Host ("      holder pid={0}{1}" -f $(if ($oldPid) { $oldPid } else { 'unknown' }), $ageText)
  if ($user) { Write-Host "      user=$user" }
  if ($fromLane) { Write-Host "      from=$fromLane" }
  if ($since) { Write-Host "      since=$since" }
  Write-Host '      Tell Spencer and wait for a single re-request — do not loop-retry.'
  Write-Host '      Re-run with -ForceStaleLock only if you are sure no other publish is running.'
}

function Test-TryAcquireLock {
  if (Test-Path -LiteralPath $lockDir) {
    $oldPid = ''
    if (Test-Path -LiteralPath $pidFile) {
      $oldPid = (Get-Content -LiteralPath $pidFile -Raw).Trim()
    }
    $stale = -not (Test-ProcessAlive $oldPid)
    if ($stale -or $ForceStaleLock) {
      Write-PublishLog "WARN: removing stale publish lock (pid=$(if ($oldPid) { $oldPid } else { 'unknown' }))"
      Remove-Item -LiteralPath $lockDir -Force -Recurse -ErrorAction SilentlyContinue
    } else {
      return $false
    }
  }
  try {
    New-Item -ItemType Directory -Path $lockDir -ErrorAction Stop | Out-Null
  } catch {
    return $false
  }
  Set-Content -LiteralPath $pidFile -Value $PID -NoNewline
  $meta = @{
    pid   = $PID
    since = (Get-Date).ToString('o')
    user  = $env:USERNAME
    from  = $From
  } | ConvertTo-Json -Compress
  Set-Content -LiteralPath $metaFile -Value $meta -Encoding UTF8
  $script:lockOwned = $true
  return $true
}

try {
  Start-PublishStage 'lock'
  $deadline = (Get-Date).AddMinutes([Math]::Max(0, $WaitLockMinutes))
  while (-not (Test-TryAcquireLock)) {
    if ((Get-Date) -ge $deadline -or $WaitLockMinutes -le 0) {
      Complete-PublishStage 'lock'
      Show-ActiveLockMessage
      Write-PublishSummary 'LOCK_BUSY'
      exit 1
    }
    Write-PublishLog 'publish-to-play: lock busy — waiting 15s…'
    Start-Sleep -Seconds 15
  }
  Complete-PublishStage 'lock'

  # Drop orphaned integration worktrees left by interrupted publishes (lock serializes).
  $wtPorcelain = & git -C $Playable worktree list --porcelain 2>$null
  if ($LASTEXITCODE -eq 0 -and $wtPorcelain) {
    foreach ($line in ($wtPorcelain | Out-String) -split "`n") {
      if ($line -match '^worktree (.+)$') {
        $wtPath = $Matches[1].Trim()
        if ($wtPath -like '*ga-publish-integ*') {
          Write-PublishLog "WARN: removing leftover integration worktree $wtPath"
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
    Write-PublishSummary 'PLAYABLE_DIRTY'
    exit 1
  }

  $explicitCommit = -not [string]::IsNullOrWhiteSpace($Commit)
  $fromDirty = Get-GitOutput $From @('status', '--porcelain')
  if ($fromDirty -and -not $explicitCommit) {
    Write-Host 'FAIL: lane worktree has uncommitted changes — commit before publish (work preserved)' -ForegroundColor Red
    Write-Host '      Or pass -Commit <approved-sha> to publish only that commit while leaving WIP uncommitted.'
    & git -C $From status --short
    Write-PublishSummary 'LANE_DIRTY'
    exit 1
  }
  if ($fromDirty -and $explicitCommit) {
    Write-PublishLog 'WARN: lane working tree is dirty; publishing only -Commit SHA (WIP left uncommitted)'
  }

  $laneBranch = Get-GitOutput $From @('rev-parse', '--abbrev-ref', 'HEAD')
  if ($laneBranch -eq 'HEAD') {
    Write-Host 'FAIL: lane is detached HEAD — check out a branch before publish' -ForegroundColor Red
    exit 1
  }

  if ($explicitCommit) {
    $laneSha = Get-GitOutput $From @('rev-parse', "$Commit^{commit}")
  } else {
    $laneSha = Get-GitOutput $From @('rev-parse', 'HEAD')
  }

  $playBranch = Get-GitOutput $Playable @('rev-parse', '--abbrev-ref', 'HEAD')
  if ($playBranch -ne $ExpectBranch) {
    Write-Host "FAIL: playable is on '$playBranch' but -ExpectBranch is '$ExpectBranch'" -ForegroundColor Red
    Write-Host '      Refusing to publish into the wrong branch. Work preserved.'
    exit 1
  }

  $before = Get-GitOutput $Playable @('rev-parse', 'HEAD')
  Write-PublishLog "publish-to-play: $laneBranch ($laneSha) → $playBranch @ $Playable"

  & git -C $Playable merge-base --is-ancestor $laneSha HEAD
  if ($LASTEXITCODE -eq 0) {
    Write-PublishLog "OK: lane already contained in playable (noop)"
    Write-PublishLog "playable: $before (unchanged)"
    Write-PublishSummary 'NOOP'
    exit 0
  }

  Start-PublishStage 'integ'
  $tempWt = Join-Path ([System.IO.Path]::GetTempPath()) ("ga-publish-integ-" + [guid]::NewGuid().ToString('N'))
  & git -C $Playable worktree add --detach $tempWt $before
  if ($LASTEXITCODE -ne 0) { throw "failed to create integration worktree at $tempWt" }
  Write-PublishLog "publish-to-play: integration worktree $tempWt"
  Complete-PublishStage 'integ'

  Start-PublishStage 'merge'
  Write-PublishLog 'publish-to-play: merging lane into integration worktree…'
  & git -C $tempWt merge --no-ff -m "publish-integ: $laneBranch into $playBranch" $laneSha
  if ($LASTEXITCODE -ne 0) {
    $conflictPaths = & git -C $tempWt diff --name-only --diff-filter=U 2>$null
    Write-Host 'FAIL: merge conflict in integration worktree — playable unchanged' -ForegroundColor Red
    Write-Host 'Conflict paths:'
    if ($conflictPaths) { $conflictPaths | ForEach-Object { Write-Host "  $_" } }
    & git -C $tempWt merge --abort 2>$null | Out-Null
    Complete-PublishStage 'merge'
    Write-PublishSummary 'MERGE_CONFLICT'
    exit 1
  }
  Complete-PublishStage 'merge'

  $integSha = Get-GitOutput $tempWt @('rev-parse', 'HEAD')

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
      Write-PublishLog 'publish-to-play: reusing playable node_modules (junction; lockfile unchanged)'
    } elseif ((Test-Path -LiteralPath $fromNm) -and -not (Test-LockfileChanged $tempWt $From)) {
      $reuse = $fromNm
      Write-PublishLog 'publish-to-play: reusing lane node_modules (junction; lockfile unchanged)'
    }
    if ($reuse) {
      New-Item -ItemType Junction -Path $nm -Target $reuse | Out-Null
    } else {
      Push-Location $tempWt
      try {
        Invoke-LoggedNpm 'ci' 'npm ci'
      } finally { Pop-Location }
    }
  }

  Push-Location $tempWt
  try {
    if (-not $SkipTest) {
      Start-PublishStage 'test'
      Invoke-LoggedNpm 'test' 'npm test'
      Complete-PublishStage 'test'
    }
    if (-not $SkipLint) {
      Start-PublishStage 'lint'
      Invoke-LoggedNpm 'lint' 'npm run lint'
      Complete-PublishStage 'lint'
    }
    if (-not $SkipBuild) {
      Start-PublishStage 'build'
      Invoke-LoggedNpm 'build' 'npm run build'
      Complete-PublishStage 'build'
    }
  } finally {
    Pop-Location
  }

  $playDirty2 = Get-GitOutput $Playable @('status', '--porcelain')
  if ($playDirty2) {
    Write-Host 'FAIL: playable became dirty during validation — refusing update (work preserved)' -ForegroundColor Red
    & git -C $Playable status --short
    Write-PublishSummary 'PLAYABLE_DIRTY_LATE'
    exit 1
  }
  $now = Get-GitOutput $Playable @('rev-parse', 'HEAD')
  if ($now -ne $before) {
    Write-Host "FAIL: playable HEAD moved during publish ($before → $now) — refusing update" -ForegroundColor Red
    Write-PublishSummary 'HEAD_MOVED'
    exit 1
  }

  Start-PublishStage 'fast-forward'
  Write-PublishLog "publish-to-play: fast-forward playable to validated $integSha…"
  & git -C $Playable merge --ff-only $integSha
  if ($LASTEXITCODE -ne 0) {
    Write-Host 'FAIL: playable fast-forward failed — playable left at previous tip' -ForegroundColor Red
    Complete-PublishStage 'fast-forward'
    Write-PublishSummary 'FF_FAILED'
    exit 1
  }
  Complete-PublishStage 'fast-forward'

  $after = Get-GitOutput $Playable @('rev-parse', 'HEAD')
  Write-PublishLog "OK: published $laneBranch → $playBranch"
  Write-PublishLog "playable: $before → $after"
  Write-PublishLog 'Refresh the Vite playable browser if HMR did not pick up changes.'
  Write-PublishSummary 'OK'
  # After FF only — never on failure / never before. Detached; must not delay publish exit.
  Start-BackupPushDetached
  exit 0
}
catch {
  Write-Host "FAIL: $($_.Exception.Message)" -ForegroundColor Red
  if ($tempWt -and (Test-Path -LiteralPath $tempWt)) {
    $conflictPaths = & git -C $tempWt diff --name-only --diff-filter=U 2>$null
    if ($conflictPaths) {
      Write-Host 'Conflict paths:'
      $conflictPaths | ForEach-Object { Write-Host "  $_" }
    }
    & git -C $tempWt merge --abort 2>$null | Out-Null
  }
  Write-PublishSummary 'ERROR'
  exit 1
}
finally {
  Remove-TempWorktree
  Remove-PublishLock
}
