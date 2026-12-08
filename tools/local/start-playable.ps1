# Start (or reuse) local Vite for the playable checkout and open the browser.
# Portable: pass -Playable. Requires pwsh (PowerShell 7+).
[CmdletBinding()]
param(
  [string]$Playable = 'C:\GameDevelopment\Gladiator-Arena',
  [string]$UrlPath = '/?setup=multiplayer',
  [int]$PreferredPort = 5174,
  [string]$LauncherLog = 'C:\GameDevelopment\launcher.log',
  [switch]$NoBrowser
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

function Test-ViteUrl([string]$Url) {
  try {
    $r = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2
    if ($r.StatusCode -ne 200) { return $false }
    return ($r.Content -match '/@vite/client' -or $r.Content -match 'from "/@react-refresh"')
  } catch {
    return $false
  }
}

function Find-PlayableVitePort([string]$PlayablePath, [int]$WantPort) {
  $norm = ($PlayablePath -replace '\\', '/').TrimEnd('/')
  $procs = Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" -ErrorAction SilentlyContinue
  foreach ($proc in $procs) {
    $cmd = [string]$proc.CommandLine
    if (-not $cmd) { continue }
    if ($cmd -notmatch 'vite') { continue }
    $cmdNorm = $cmd -replace '\\', '/'
    if ($cmdNorm -notlike "*$norm*") { continue }
    $conns = netstat -ano | Select-String -Pattern ("LISTENING\s+" + $proc.ProcessId + '\s*$')
    foreach ($line in $conns) {
      if ($line -match ':(\d+)\s+') {
        $port = [int]$Matches[1]
        if ($port -eq $WantPort) { return $port }
      }
    }
  }
  return $null
}

function Resolve-NodeExe {
  foreach ($c in @(
    "${env:ProgramFiles}\nodejs\node.exe",
    "${env:ProgramFiles(x86)}\nodejs\node.exe",
    (Get-Command node.exe -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source)
  )) {
    if ($c -and (Test-Path -LiteralPath $c) -and ($c -notmatch 'cursor-agent')) { return $c }
  }
  throw 'node.exe not found (install Node.js)'
}

try {
  Write-LauncherLog "start-playable begin playable=$Playable preferredPort=$PreferredPort"

  if (-not (Test-Path -LiteralPath $Playable)) {
    Write-LauncherLog "FAIL: playable not found: $Playable"
    exit 1
  }
  if (-not (Test-Path -LiteralPath (Join-Path $Playable 'package.json'))) {
    Write-LauncherLog "FAIL: not a game checkout (no package.json): $Playable"
    exit 1
  }

  $Playable = (Resolve-Path -LiteralPath $Playable).Path
  $targetUrl = "http://127.0.0.1:$PreferredPort$UrlPath"
  $openUrl = $null

  $ownedPort = Find-PlayableVitePort $Playable $PreferredPort
  if ($ownedPort -and (Test-ViteUrl $targetUrl)) {
    $openUrl = $targetUrl
    Write-LauncherLog "Reusing playable Vite at $openUrl"
  }

  if (-not $openUrl) {
    $viteJs = Join-Path $Playable 'node_modules\vite\bin\vite.js'
    $viteCmd = Join-Path $Playable 'node_modules\.bin\vite.cmd'
    $needsCi = -not (Test-Path -LiteralPath (Join-Path $Playable 'node_modules')) `
      -or -not (Test-Path -LiteralPath $viteJs)

    if ($needsCi) {
      Write-LauncherLog 'Dependencies incomplete - running npm ci...'
      Push-Location $Playable
      try {
        npm ci
        if ($LASTEXITCODE -ne 0) { throw "npm ci failed ($LASTEXITCODE)" }
      } finally { Pop-Location }
    }

    if (-not (Test-Path -LiteralPath $viteJs)) {
      Write-LauncherLog "FAIL: missing $viteJs after npm ci"
      exit 1
    }

    $node = Resolve-NodeExe
    $logDir = Join-Path $Playable '.local-dev'
    New-Item -ItemType Directory -Force -Path $logDir | Out-Null
    $outLog = Join-Path $logDir 'vite-out.log'
    $errLog = Join-Path $logDir 'vite-err.log'
    Write-LauncherLog "Starting Vite via $node $viteJs on port $PreferredPort..."

    # Invoke vite.js directly so a broken/missing node_modules/.bin still works under Explorer double-click.
    $viteArgs = @(
      "`"$viteJs`"",
      '--host', '127.0.0.1',
      '--port', "$PreferredPort",
      '--strictPort'
    ) -join ' '

    Start-Process -FilePath $node -ArgumentList $viteArgs `
      -WorkingDirectory $Playable -WindowStyle Minimized `
      -RedirectStandardOutput $outLog -RedirectStandardError $errLog | Out-Null

    $deadline = (Get-Date).AddSeconds(60)
    while ((Get-Date) -lt $deadline) {
      Start-Sleep -Milliseconds 500
      if (Test-ViteUrl $targetUrl) {
        $openUrl = $targetUrl
        break
      }
      if ((Test-Path $errLog) -and (Get-Content $errLog -Raw -ErrorAction SilentlyContinue) -match 'EADDRINUSE|strictPort|Port \d+ is already in use') {
        break
      }
    }

    if (-not $openUrl) {
      Write-LauncherLog "FAIL: Vite did not become ready at $targetUrl"
      if (Test-Path $errLog) {
        Write-LauncherLog '--- vite-err.log ---'
        Get-Content $errLog -Tail 40 | ForEach-Object { Write-LauncherLog $_ }
      }
      if (Test-Path $outLog) {
        Write-LauncherLog '--- vite-out.log ---'
        Get-Content $outLog -Tail 40 | ForEach-Object { Write-LauncherLog $_ }
      }
      exit 1
    }
    Write-LauncherLog "Vite ready at $openUrl"
  }

  if (-not $NoBrowser) {
    Write-LauncherLog "Opening browser: $openUrl"
    Start-Process $openUrl | Out-Null
  }

  Write-LauncherLog "OK: $openUrl"
  exit 0
}
catch {
  Write-LauncherLog ("FAIL: {0}" -f $_.Exception.Message)
  exit 1
}
