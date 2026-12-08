# Start (or reuse) local Vite for the playable checkout and open the browser.
# Portable: pass -Playable. No GitHub. Requires pwsh (PowerShell 7+).
[CmdletBinding()]
param(
  [string]$Playable = 'C:\GameDevelopment\Gladiator-Arena',
  [string]$UrlPath = '/?setup=multiplayer',
  [int]$PreferredPort = 5173,
  [int]$PortScanMax = 5180,
  [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'

function Test-ViteUrl([string]$Url) {
  try {
    $r = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2
    if ($r.StatusCode -ne 200) { return $false }
    # Require Vite client markers (avoid matching unrelated local UIs).
    return ($r.Content -match '/@vite/client' -or $r.Content -match 'from "/@react-refresh"')
  } catch {
    return $false
  }
}

function Find-PlayableVitePort([string]$PlayablePath, [int]$MinPort, [int]$MaxPort) {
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
        if ($port -ge $MinPort -and $port -le $MaxPort) { return $port }
      }
    }
  }
  return $null
}

if (-not (Test-Path -LiteralPath $Playable)) {
  Write-Host "FAIL: playable not found: $Playable" -ForegroundColor Red
  exit 1
}
if (-not (Test-Path -LiteralPath (Join-Path $Playable 'package.json'))) {
  Write-Host "FAIL: not a game checkout (no package.json): $Playable" -ForegroundColor Red
  exit 1
}

$Playable = (Resolve-Path -LiteralPath $Playable).Path
$openUrl = $null

# Prefer a Vite node process whose command line points at this playable checkout.
$ownedPort = Find-PlayableVitePort $Playable $PreferredPort $PortScanMax
if ($ownedPort) {
  $candidate = "http://127.0.0.1:$ownedPort$UrlPath"
  if (Test-ViteUrl $candidate) {
    $openUrl = $candidate
    Write-Host "Reusing playable Vite at $openUrl"
  }
}

if (-not $openUrl) {
  for ($port = $PreferredPort; $port -le $PortScanMax; $port++) {
    $candidate = "http://127.0.0.1:$port$UrlPath"
    if (Test-ViteUrl $candidate) {
      $openUrl = $candidate
      Write-Host "Reusing Vite already running at $openUrl"
      break
    }
  }
}

if (-not $openUrl) {
  if (-not (Test-Path -LiteralPath (Join-Path $Playable 'node_modules'))) {
    Write-Host 'node_modules missing — running npm ci…'
    Push-Location $Playable
    try {
      npm ci
      if ($LASTEXITCODE -ne 0) { throw "npm ci failed ($LASTEXITCODE)" }
    } finally { Pop-Location }
  }

  $logDir = Join-Path $Playable '.local-dev'
  New-Item -ItemType Directory -Force -Path $logDir | Out-Null
  $outLog = Join-Path $logDir 'vite-out.log'
  $errLog = Join-Path $logDir 'vite-err.log'
  $port = $PreferredPort
  Write-Host "Starting Vite in $Playable (prefer port $port)…"

  $arg = "/c npm run dev -- --host 127.0.0.1 --port $port --strictPort"
  # If preferred port is busy with a non-Vite listener, let Vite pick the next free port.
  $argLoose = "/c npm run dev -- --host 127.0.0.1 --port $port"
  Start-Process -FilePath 'cmd.exe' -ArgumentList $argLoose `
    -WorkingDirectory $Playable -WindowStyle Minimized `
    -RedirectStandardOutput $outLog -RedirectStandardError $errLog | Out-Null

  $deadline = (Get-Date).AddSeconds(45)
  while ((Get-Date) -lt $deadline) {
    Start-Sleep -Milliseconds 500
    for ($p = $PreferredPort; $p -le $PortScanMax; $p++) {
      $candidate = "http://127.0.0.1:$p$UrlPath"
      if (Test-ViteUrl $candidate) {
        $openUrl = $candidate
        break
      }
    }
    if ($openUrl) { break }
  }

  if (-not $openUrl) {
    Write-Host 'FAIL: Vite did not become ready in time. Logs:' -ForegroundColor Red
    if (Test-Path $errLog) { Get-Content $errLog -Tail 40 }
    if (Test-Path $outLog) { Get-Content $outLog -Tail 40 }
    exit 1
  }
  Write-Host "Vite ready at $openUrl"
}

if (-not $NoBrowser) {
  Start-Process $openUrl | Out-Null
}

Write-Host "OK: $openUrl"
