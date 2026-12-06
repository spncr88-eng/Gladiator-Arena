$ErrorActionPreference = 'Stop'
$master = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$gateway = 'http://127.0.0.1:5201'
$node = (Get-Command node.exe).Source
$cloudflared = (Get-Command cloudflared.exe).Source
$server = Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'node.exe' -and $_.CommandLine -like '*tools/multiplayer/public-server.mjs*' }
if (-not $server) {
    Push-Location $master
    try { & npm.cmd run build; if ($LASTEXITCODE -ne 0) { throw 'Multiplayer build failed.' } } finally { Pop-Location }
    $server = Start-Process -FilePath $node -ArgumentList 'tools/multiplayer/public-server.mjs' -WorkingDirectory $master -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $master 'multiplayer-server.log') -RedirectStandardError (Join-Path $master 'multiplayer-server-error.log')
}
$ready = $false
for ($i=0; $i -lt 30; $i++) {
    try { $identity = Invoke-RestMethod "$gateway/master-identity.json" -TimeoutSec 2; if ($identity.id -eq 'gladiator-arena-master-design-lab') { $ready=$true; break } } catch {}
    Start-Sleep -Milliseconds 500
}
if (-not $ready) { throw 'Multiplayer gateway could not start on 5201. The Master Design Lab remains on 5200. Check multiplayer-server-error.log.' }
$tunnel = Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'cloudflared.exe' -and $_.CommandLine -like '*http://127.0.0.1:5201*' }
$log = Join-Path $master 'multiplayer-tunnel-error.log'
if (-not $tunnel) {
    Start-Process -FilePath $cloudflared -ArgumentList 'tunnel','--url',$gateway,'--no-autoupdate' -WorkingDirectory $master -WindowStyle Hidden -RedirectStandardOutput (Join-Path $master 'multiplayer-tunnel.log') -RedirectStandardError $log
}
for ($i=0; $i -lt 60; $i++) {
    if (Test-Path -LiteralPath $log) {
        $match = [regex]::Match((Get-Content -LiteralPath $log -Raw),'https://[a-z0-9-]+\.trycloudflare\.com')
        if ($match.Success) {
            Write-Host "Open $($match.Value), click Host online game, then Copy invite link. Keep this computer awake."
            Start-Process $match.Value
            exit 0
        }
    }
    Start-Sleep -Milliseconds 500
}
throw 'No public link was received. Check multiplayer-tunnel-error.log.'
