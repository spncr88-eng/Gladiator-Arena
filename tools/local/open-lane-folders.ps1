# Open specialty lane worktrees in NEW classic editor windows (not Agent/Project glass).
# Portable: pass -WorktreeRoot. Exactly one launch per lane. Logs to launcher.log.
[CmdletBinding()]
param(
  [string]$WorktreeRoot = 'C:\GameDevelopment\Gladiator-Arena-wt',
  [string[]]$Lanes = @('gameplay', 'cards'),
  [string]$LauncherLog = 'C:\GameDevelopment\launcher.log'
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

function Resolve-CursorCli {
  $candidates = @(
    "$env:LOCALAPPDATA\Programs\cursor\resources\app\bin\cursor.cmd",
    "$env:LOCALAPPDATA\Programs\Cursor\resources\app\bin\cursor.cmd"
  )
  foreach ($cmdPath in $candidates) {
    if (-not (Test-Path -LiteralPath $cmdPath)) { continue }
    $exe = Join-Path (Split-Path $cmdPath -Parent) '..\..\..\Cursor.exe'
    $cli = Join-Path (Split-Path $cmdPath -Parent) '..\out\cli.js'
    $exe = [IO.Path]::GetFullPath($exe)
    $cli = [IO.Path]::GetFullPath($cli)
    if ((Test-Path -LiteralPath $exe) -and (Test-Path -LiteralPath $cli)) {
      return [pscustomobject]@{ Exe = $exe; Cli = $cli; Cmd = $cmdPath }
    }
  }
  return $null
}

try {
  Write-LauncherLog "open-lane-folders begin root=$WorktreeRoot lanes=$($Lanes -join ',')"

  $cursor = Resolve-CursorCli
  if (-not $cursor) {
    Write-LauncherLog 'FAIL: Cursor/Grok Build editor CLI not found under LocalAppData\Programs\cursor'
    exit 1
  }
  Write-LauncherLog "Using editor CLI exe=$($cursor.Exe)"

  foreach ($lane in $Lanes) {
    $path = Join-Path $WorktreeRoot $lane
    if (-not (Test-Path -LiteralPath $path)) {
      Write-LauncherLog "FAIL: missing worktree $path"
      exit 1
    }
    $full = (Resolve-Path -LiteralPath $path).Path

    # --classic: editor folder window (NOT --glass Agent/Project UI)
    # -n: new window; do not reuse the existing Project coordinator window
    $argList = @(
      "`"$($cursor.Cli)`"",
      '--classic',
      '-n',
      "`"$full`""
    ) -join ' '

    Write-LauncherLog "Opening classic window: $full"
    # Match resources\app\bin\cursor.cmd: run cli.js under ELECTRON_RUN_AS_NODE.
    # --classic -n opens a NEW editor folder window (never --glass / Project Agent UI).
    $prevNode = $env:ELECTRON_RUN_AS_NODE
    $env:ELECTRON_RUN_AS_NODE = '1'
    $env:VSCODE_DEV = ''
    try {
      $proc = Start-Process -FilePath $cursor.Exe -ArgumentList @(
        $cursor.Cli,
        '--classic',
        '-n',
        $full
      ) -PassThru -WindowStyle Hidden
    } finally {
      if ($null -eq $prevNode) { Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue }
      else { $env:ELECTRON_RUN_AS_NODE = $prevNode }
    }
    if (-not $proc) {
      Write-LauncherLog "FAIL: could not start editor for $full"
      exit 1
    }
    Write-LauncherLog "Launched pid=$($proc.Id) for $lane"
    Start-Sleep -Milliseconds 1500
  }

  Write-LauncherLog 'OK: opened gameplay + cards in new classic windows'
  exit 0
}
catch {
  Write-LauncherLog ("FAIL: {0}" -f $_.Exception.Message)
  exit 1
}
