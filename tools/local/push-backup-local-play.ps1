# Detached / manual push of local/play → origin backup/local-play.
# Never force-pushes. Never touches playtest/live. Never takes the publish lock.
# Safe to run while Vite / lane worktrees are active (git push only reads objects).
# Coalesce: if another backup push holds the lock, skip (next publish carries the tip).
#
# Env:
#   GA_BACKUP_REMOTE_URL  Override push URL (for dry-fail tests). Default: origin.
#   GIT_TERMINAL_PROMPT=0 / GCM_INTERACTIVE=never are set here so auth never hangs.
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$Playable,
  [string]$SourceRef = 'local/play',
  [string]$BackupRef = 'backup/local-play',
  [int]$TimeoutSeconds = 120
)

$ErrorActionPreference = 'Stop'

function Resolve-RepoPath([string]$Path) {
  return (Resolve-Path -LiteralPath $Path).Path
}

$Playable = Resolve-RepoPath $Playable
$logDir = Join-Path $Playable '.local-dev'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$logFile = Join-Path $logDir 'publish.log'
$statusFile = Join-Path $logDir 'backup-last.txt'
$lockDir = Join-Path $logDir 'backup-push.lock'
$pidFile = Join-Path $lockDir 'pid'

function Write-BackupLog([string]$Message) {
  $line = '{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message
  try { Add-Content -LiteralPath $logFile -Value $line -Encoding UTF8 } catch { }
  try { Set-Content -LiteralPath $statusFile -Value $line -Encoding UTF8 } catch { }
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

# Coalesce lock (separate from gladiator-publish.lock).
$lockOwned = $false
try {
  if (Test-Path -LiteralPath $lockDir) {
    $oldPid = ''
    if (Test-Path -LiteralPath $pidFile) {
      $oldPid = (Get-Content -LiteralPath $pidFile -Raw).Trim()
    }
    if (Test-ProcessAlive $oldPid) {
      Write-BackupLog "backup/$BackupRef`: result=SKIP reason=already-running pid=$oldPid"
      exit 0
    }
    Remove-Item -LiteralPath $lockDir -Force -Recurse -ErrorAction SilentlyContinue
  }
  New-Item -ItemType Directory -Path $lockDir -ErrorAction Stop | Out-Null
  Set-Content -LiteralPath $pidFile -Value $PID -NoNewline
  $lockOwned = $true
}
catch {
  Write-BackupLog "backup/$BackupRef`: result=SKIP reason=lock-busy"
  exit 0
}

$started = Get-Date
$sha = ''
try {
  $sha = (& git -C $Playable rev-parse "$SourceRef^{commit}" 2>$null | Out-String).Trim()
  if (-not $sha -or $LASTEXITCODE -ne 0) {
    throw "cannot resolve $SourceRef"
  }

  # Hard guard: never push playtest/live.
  if ($BackupRef -eq 'playtest/live' -or $SourceRef -eq 'playtest/live') {
    throw 'refusing to push playtest/live (backup only)'
  }

  $env:GIT_TERMINAL_PROMPT = '0'
  $env:GCM_INTERACTIVE = 'never'

  $remote = 'origin'
  if (-not [string]::IsNullOrWhiteSpace($env:GA_BACKUP_REMOTE_URL)) {
    $remote = $env:GA_BACKUP_REMOTE_URL.Trim()
  }

  $refspec = "${SourceRef}:${BackupRef}"
  $gitArgs = @('-C', $Playable, 'push', $remote, $refspec)
  # Never --force / --force-with-lease.

  $outFile = Join-Path $logDir 'backup-push-stdout.txt'
  $errFile = Join-Path $logDir 'backup-push-stderr.txt'
  foreach ($f in @($outFile, $errFile)) {
    if (Test-Path -LiteralPath $f) { Remove-Item -LiteralPath $f -Force -ErrorAction SilentlyContinue }
  }

  $proc = Start-Process -FilePath 'git' -ArgumentList $gitArgs `
    -NoNewWindow -PassThru `
    -RedirectStandardOutput $outFile `
    -RedirectStandardError $errFile

  $timedOut = $false
  if (-not $proc.WaitForExit($TimeoutSeconds * 1000)) {
    $timedOut = $true
    try { $proc.Kill() } catch { }
    try { $proc.WaitForExit(5000) } catch { }
  }

  $ms = [int]((Get-Date) - $started).TotalMilliseconds
  $ec = if ($timedOut) { -1 } else { $proc.ExitCode }

  $errText = ''
  if (Test-Path -LiteralPath $errFile) {
    $errText = (Get-Content -LiteralPath $errFile -Raw -ErrorAction SilentlyContinue)
    if ($null -eq $errText) { $errText = '' }
    $errText = $errText.Trim()
  }

  if ($timedOut) {
    Write-BackupLog "backup/$BackupRef`: SHA=$sha result=TIMEOUT duration=${ms}ms"
    exit 1
  }
  if ($ec -eq 0) {
    Write-BackupLog "backup/$BackupRef`: SHA=$sha result=OK duration=${ms}ms"
    exit 0
  }

  $reason = 'push-failed'
  if ($errText -match '(?i)auth|credential|login|403|401|denied') {
    $reason = 'auth'
  } elseif ($errText -match '(?i)could not resolve|network|timed out|unreachable|Failed to connect') {
    $reason = 'offline'
  } elseif ($errText -match '(?i)non-fast-forward|rejected') {
    $reason = 'non-ff'
  }
  $snip = if ($errText.Length -gt 160) { $errText.Substring(0, 160) + '…' } else { $errText }
  $snip = ($snip -replace '\s+', ' ').Trim()
  Write-BackupLog "backup/$BackupRef`: SHA=$sha result=FAIL reason=$reason duration=${ms}ms detail=$snip"
  exit 1
}
catch {
  $ms = [int]((Get-Date) - $started).TotalMilliseconds
  $msg = ($_.Exception.Message -replace '\s+', ' ').Trim()
  if ($msg.Length -gt 160) { $msg = $msg.Substring(0, 160) + '…' }
  Write-BackupLog "backup/$BackupRef`: SHA=$(if ($sha) { $sha } else { '?' }) result=FAIL reason=error duration=${ms}ms detail=$msg"
  exit 1
}
finally {
  if ($lockOwned -and (Test-Path -LiteralPath $lockDir)) {
    Remove-Item -LiteralPath $lockDir -Force -Recurse -ErrorAction SilentlyContinue
  }
}
