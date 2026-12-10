# Historical. Opens the old lane worktrees in separate Cursor windows.
# Everyday development uses one window on the playable checkout.
# Uses a dedicated --user-data-dir per lane so the second -n cannot replace the first window.
[CmdletBinding()]
param(
  [string]$WorktreeRoot = 'C:\GameDevelopment\Gladiator-Arena-wt',
  [string[]]$Lanes = @('gameplay', 'cards', 'ui', 'components'),
  [string]$LauncherLog = 'C:\GameDevelopment\launcher.log',
  [string]$ProfileRoot = 'C:\GameDevelopment\.cursor-lane-profiles',
  [int]$WindowWaitSeconds = 45,
  [int]$GapMilliseconds = 3000
)

$ErrorActionPreference = 'Stop'

function Write-LauncherLog([string]$Message) {
  if (-not $LauncherLog) { return }
  $line = '{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message
  try {
    $dir = Split-Path -Parent $LauncherLog
    if ($dir -and -not (Test-Path -LiteralPath $dir)) {
      New-Item -ItemType Directory -Force -Path $dir | Out-Null
    }
    Add-Content -LiteralPath $LauncherLog -Value $line -Encoding UTF8
  } catch { }
  Write-Host $Message
}

function Resolve-CursorExe {
  foreach ($exe in @(
    "$env:LOCALAPPDATA\Programs\cursor\Cursor.exe",
    "$env:LOCALAPPDATA\Programs\Cursor\Cursor.exe"
  )) {
    if (Test-Path -LiteralPath $exe) { return (Resolve-Path -LiteralPath $exe).Path }
  }
  return $null
}

function Test-LaneInstance([string]$ProfilePath) {
  $needle = ($ProfilePath -replace '\\', '/').TrimEnd('/')
  $procs = Get-CimInstance Win32_Process -Filter "Name = 'Cursor.exe'" -ErrorAction SilentlyContinue
  foreach ($proc in $procs) {
    $cmd = [string]$proc.CommandLine
    if (-not $cmd) { continue }
    $cmdFwd = $cmd -replace '\\', '/'
    if ($cmdFwd -like "*user-data-dir=$needle*" -or $cmdFwd -like "*user-data-dir=`"$needle*" -or $cmdFwd -like "*--user-data-dir=$needle*") {
      return $true
    }
    # Also match without equals quoting variants
    if ($cmdFwd -like "*$needle*" -and $cmdFwd -like '*user-data-dir*') {
      return $true
    }
  }
  return $false
}

function Wait-LaneInstance([string]$ProfilePath, [int]$TimeoutSec) {
  $deadline = (Get-Date).AddSeconds($TimeoutSec)
  while ((Get-Date) -lt $deadline) {
    if (Test-LaneInstance $ProfilePath) { return $true }
    Start-Sleep -Milliseconds 400
  }
  return (Test-LaneInstance $ProfilePath)
}

function Ensure-LaneProfileNoUpdate([string]$ProfilePath) {
  # Disable updater only inside isolated lane profiles (never touch the main install).
  $userDir = Join-Path $ProfilePath 'User'
  New-Item -ItemType Directory -Force -Path $userDir | Out-Null
  $settingsPath = Join-Path $userDir 'settings.json'
  $map = [ordered]@{}
  if (Test-Path -LiteralPath $settingsPath) {
    try {
      $parsed = Get-Content -LiteralPath $settingsPath -Raw | ConvertFrom-Json
      foreach ($p in $parsed.PSObject.Properties) { $map[$p.Name] = $p.Value }
    } catch { }
  }
  $map['update.mode'] = 'none'
  $map['update.enableWindowsBackgroundUpdates'] = $false
  ($map | ConvertTo-Json -Depth 10) | Set-Content -LiteralPath $settingsPath -Encoding UTF8

  $argvPath = Join-Path $ProfilePath 'argv.json'
  @{ 'disable-updates' = $true } | ConvertTo-Json | Set-Content -LiteralPath $argvPath -Encoding UTF8
}

try {
  Write-LauncherLog "open-lane-folders begin root=$WorktreeRoot lanes=$($Lanes -join ',')"

  $exe = Resolve-CursorExe
  if (-not $exe) {
    Write-LauncherLog 'FAIL: Cursor.exe not found under LocalAppData\Programs\cursor'
    exit 1
  }
  Write-LauncherLog "Using editor exe=$exe"
  New-Item -ItemType Directory -Force -Path $ProfileRoot | Out-Null

  $opened = @()
  foreach ($lane in $Lanes) {
    $path = Join-Path $WorktreeRoot $lane
    if (-not (Test-Path -LiteralPath $path)) {
      Write-LauncherLog "FAIL: missing worktree $path"
      exit 1
    }
    $full = (Resolve-Path -LiteralPath $path).Path
    $profile = Join-Path $ProfileRoot $lane
    New-Item -ItemType Directory -Force -Path $profile | Out-Null
    Ensure-LaneProfileNoUpdate $profile

    if (Test-LaneInstance $profile) {
      Write-LauncherLog "Already open ($lane profile): $full"
      $opened += [pscustomobject]@{ Lane = $lane; Path = $full; Profile = $profile }
      continue
    }

    Write-LauncherLog "Opening isolated classic window for $lane -> $full"
    Write-LauncherLog "  user-data-dir=$profile (update.mode=none)"

    # Separate user-data-dir => separate Electron instance => cannot steal the other lane window.
    $proc = Start-Process -FilePath $exe -ArgumentList @(
      "--user-data-dir=$profile",
      '--new-window',
      $full
    ) -PassThru

    if (-not $proc) {
      Write-LauncherLog "FAIL: Start-Process returned null for $lane"
      exit 1
    }
    Write-LauncherLog "Launched pid=$($proc.Id) for $lane"

    if (-not (Wait-LaneInstance $profile $WindowWaitSeconds)) {
      Write-LauncherLog "FAIL: timed out waiting for $lane window (profile $profile)"
      exit 1
    }
    Write-LauncherLog "Window confirmed for $lane"
    $opened += [pscustomobject]@{ Lane = $lane; Path = $full; Profile = $profile }

    if ($lane -ne $Lanes[-1]) {
      Write-LauncherLog "Waiting ${GapMilliseconds}ms before next lane…"
      Start-Sleep -Milliseconds $GapMilliseconds
    }
  }

  $missing = @()
  foreach ($o in $opened) {
    if (-not (Test-LaneInstance $o.Profile)) { $missing += $o.Lane }
  }
  if ($missing.Count -gt 0) {
    Write-LauncherLog ("FAIL: lane windows missing after launch: {0}" -f ($missing -join ', '))
    exit 1
  }

  Write-LauncherLog ("OK: {0} distinct classic windows open ({1})" -f $opened.Count, (($opened | ForEach-Object { $_.Lane }) -join ', '))
  exit 0
}
catch {
  Write-LauncherLog ("FAIL: {0}" -f $_.Exception.Message)
  exit 1
}
