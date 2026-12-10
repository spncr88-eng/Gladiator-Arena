# Start (or reuse) the local game. Idempotent.
# Default: playable checkout on 5174 only, and open that tab.
# -WithLanes also starts the old lane worktree servers. Requires pwsh (PowerShell 7+).
[CmdletBinding()]
param(
  [string]$Playable = 'C:\GameDevelopment\Gladiator-Arena',
  [string]$WorktreeRoot = 'C:\GameDevelopment\Gladiator-Arena-wt',
  [string]$UrlPath = '/?setup=multiplayer',
  [string]$LauncherLog = 'C:\GameDevelopment\launcher.log',
  # Deprecated compatibility: stale Desktop wrappers still pass -PreferredPort.
  # Ports are fixed (5174/5175/5181/5182/5183); value is ignored.
  [int]$PreferredPort = 5174,
  [switch]$NoBrowser,
  # Accepted for older commands. The default is already playable-only.
  [switch]$PlayableOnly,
  # Recovery: also start the old lane worktrees on 5175/5181/5182/5183.
  [switch]$WithLanes,
  # With -WithLanes, also open the lane preview tabs.
  [switch]$OpenLanes
)

$ErrorActionPreference = 'Stop'

$Previews = @(
  [pscustomobject]@{ Name = 'playable'; Path = $Playable; Port = 5174; Label = 'PLAYABLE 5174'; UrlPath = $UrlPath }
  [pscustomobject]@{ Name = 'gameplay'; Path = (Join-Path $WorktreeRoot 'gameplay'); Port = 5175; Label = 'GAMEPLAY 5175 (preview)'; UrlPath = $UrlPath }
  [pscustomobject]@{ Name = 'cards'; Path = (Join-Path $WorktreeRoot 'cards'); Port = 5181; Label = 'CARDS 5181 (preview)'; UrlPath = $UrlPath }
  [pscustomobject]@{ Name = 'ui'; Path = (Join-Path $WorktreeRoot 'ui'); Port = 5182; Label = 'UI 5182 (preview)'; UrlPath = $UrlPath }
  [pscustomobject]@{ Name = 'components'; Path = (Join-Path $WorktreeRoot 'components'); Port = 5183; Label = 'COMPONENTS 5183 (preview)'; UrlPath = $UrlPath }
)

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

function Test-PortListening([int]$Port) {
  try {
    $client = New-Object System.Net.Sockets.TcpClient
    $iar = $client.BeginConnect('127.0.0.1', $Port, $null, $null)
    $ok = $iar.AsyncWaitHandle.WaitOne(400)
    if (-not $ok) { $client.Close(); return $false }
    $client.EndConnect($iar)
    $client.Close()
    return $true
  } catch {
    return $false
  }
}

function Find-CheckoutVitePort([string]$CheckoutPath, [int]$WantPort) {
  $norm = ($CheckoutPath -replace '\\', '/').TrimEnd('/')
  $procs = Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" -ErrorAction SilentlyContinue
  foreach ($proc in $procs) {
    $cmd = [string]$proc.CommandLine
    if (-not $cmd) { continue }
    if ($cmd -notmatch 'vite') { continue }
    $cmdNorm = $cmd -replace '\\', '/'
    if ($cmdNorm -notlike "*$norm*") { continue }
    $conns = netstat -ano | Select-String -Pattern ("LISTENING\s+" + $proc.ProcessId + '\s*$')
    foreach ($line in $conns) {
      if ($line -match '127\.0\.0\.1:(\d+)\s+') {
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

function Start-PreviewVite {
  param(
    [string]$Checkout,
    [int]$Port,
    [string]$Label
  )

  $targetUrl = "http://127.0.0.1:$Port/"
  $ownedPort = Find-CheckoutVitePort $Checkout $Port
  if ($ownedPort -and (Test-ViteUrl $targetUrl)) {
    Write-LauncherLog "Reusing $Label Vite at $targetUrl"
    return $targetUrl
  }
  if ((Test-PortListening $Port) -and (Test-ViteUrl $targetUrl)) {
    Write-LauncherLog "Reusing listening Vite at $targetUrl ($Label)"
    return $targetUrl
  }
  if (Test-PortListening $Port) {
    Write-LauncherLog "FAIL: port $Port already in use (strictPort). Not $Label on 127.0.0.1. Free it or stop the other process."
    throw "port $Port busy"
  }

  $viteJs = Join-Path $Checkout 'node_modules\vite\bin\vite.js'
  $needsCi = -not (Test-Path -LiteralPath (Join-Path $Checkout 'node_modules')) `
    -or -not (Test-Path -LiteralPath $viteJs)
  if ($needsCi) {
    Write-LauncherLog "Dependencies incomplete for $Label - running npm ci..."
    Push-Location $Checkout
    try {
      npm ci
      if ($LASTEXITCODE -ne 0) { throw "npm ci failed ($LASTEXITCODE)" }
    } finally { Pop-Location }
  }
  if (-not (Test-Path -LiteralPath $viteJs)) {
    throw "missing $viteJs after npm ci"
  }

  $node = Resolve-NodeExe
  $logDir = Join-Path $Checkout '.local-dev'
  New-Item -ItemType Directory -Force -Path $logDir | Out-Null
  $safe = ($Label -replace '[^\w\-]+', '_').ToLowerInvariant()
  $outLog = Join-Path $logDir "vite-$safe-out.log"
  $errLog = Join-Path $logDir "vite-$safe-err.log"
  Write-LauncherLog "Starting $Label on 127.0.0.1:$Port (strictPort)…"

  # cmd.exe sets env for the child only (no persistent shell pollution).
  $cmd = "set `"VITE_PREVIEW_LABEL=$Label`" && set `"VITE_TUNNEL_HMR=0`" && `"$node`" `"$viteJs`" --host 127.0.0.1 --port $Port --strictPort"
  Start-Process -FilePath 'cmd.exe' -ArgumentList @('/c', $cmd) `
    -WorkingDirectory $Checkout -WindowStyle Minimized `
    -RedirectStandardOutput $outLog -RedirectStandardError $errLog | Out-Null

  $deadline = (Get-Date).AddSeconds(60)
  while ((Get-Date) -lt $deadline) {
    Start-Sleep -Milliseconds 400
    if (Test-ViteUrl $targetUrl) { return $targetUrl }
    if ((Test-Path $errLog) -and (Get-Content $errLog -Raw -ErrorAction SilentlyContinue) -match 'EADDRINUSE|strictPort|Port \d+ is already in use') {
      Write-LauncherLog "FAIL: strictPort — $Label could not bind 127.0.0.1:$Port (already in use)."
      Get-Content $errLog -Tail 20 | ForEach-Object { Write-LauncherLog $_ }
      throw "strictPort failed for $Port"
    }
  }

  Write-LauncherLog "FAIL: Vite did not become ready at $targetUrl ($Label)"
  if (Test-Path $errLog) {
    Get-Content $errLog -Tail 40 | ForEach-Object { Write-LauncherLog $_ }
  }
  throw "Vite not ready: $targetUrl"
}

try {
  Write-LauncherLog "start-playable begin playable=$Playable withLanes=$WithLanes playableOnly=$PlayableOnly"

  if (-not (Test-Path -LiteralPath $Playable)) {
    Write-LauncherLog "FAIL: playable not found: $Playable"
    exit 1
  }
  if (-not (Test-Path -LiteralPath (Join-Path $Playable 'package.json'))) {
    Write-LauncherLog "FAIL: not a game checkout (no package.json): $Playable"
    exit 1
  }

  $Playable = (Resolve-Path -LiteralPath $Playable).Path
  $Previews[0].Path = $Playable

  $selected = if ($WithLanes -and -not $PlayableOnly) { $Previews } else { @($Previews[0]) }
  $opened = @()

  foreach ($p in $selected) {
    if (-not (Test-Path -LiteralPath $p.Path)) {
      if ($p.Name -eq 'playable') { throw "missing playable $($p.Path)" }
      Write-LauncherLog "SKIP $($p.Name): missing worktree $($p.Path)"
      continue
    }
    $full = (Resolve-Path -LiteralPath $p.Path).Path
    $null = Start-PreviewVite -Checkout $full -Port $p.Port -Label $p.Label
    $openUrl = "http://127.0.0.1:$($p.Port)$($p.UrlPath)"
    $opened += [pscustomobject]@{ Name = $p.Name; Url = $openUrl; Label = $p.Label }
  }

  # Default: open playable only. -OpenLanes also opens lane previews (in port order).
  $toOpen = @($opened | Where-Object { $_.Name -eq 'playable' })
  if ($OpenLanes) {
    $toOpen = @($opened)
  }

  foreach ($o in $toOpen) {
    if ($NoBrowser) {
      Write-LauncherLog "Would open browser: $($o.Url) [$($o.Label)]"
    } else {
      Write-LauncherLog "Opening browser: $($o.Url) [$($o.Label)]"
      Start-Process $o.Url | Out-Null
      Start-Sleep -Milliseconds 350
    }
  }

  $laneUrls = @($opened | Where-Object { $_.Name -ne 'playable' })
  if ($laneUrls.Count -gt 0) {
    Write-LauncherLog ("Lane previews: {0}" -f (($laneUrls | ForEach-Object { "$($_.Label)=$($_.Url)" }) -join '; '))
  }

  Write-LauncherLog ("OK: {0}" -f (($opened | ForEach-Object { "$($_.Label)=$($_.Url)" }) -join '; '))
  Write-LauncherLog 'Note: other local servers (5180 lab, 5200 Master Design Lab, 5201+cloudflared) are left alone.'
  exit 0
}
catch {
  Write-LauncherLog ("FAIL: {0}" -f $_.Exception.Message)
  exit 1
}
