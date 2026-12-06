$ErrorActionPreference = 'Stop'
$masterFolder = Join-Path $PSScriptRoot 'Master-Design-Lab'
$masterUrl = 'http://127.0.0.1:5200/master-design-lab.html'
$identityUrl = 'http://127.0.0.1:5200/master-identity.json'
$masterResponds = $false
try {
    $identity = Invoke-RestMethod -Uri $identityUrl -TimeoutSec 2
    if ($identity.id -ne 'gladiator-arena-master-design-lab') { throw 'Port 5200 is occupied by a different server.' }
    $masterResponds = $true
} catch {
    if ($_.Exception.Message -like '*occupied*') { throw }
}
if (-not $masterResponds) {
    $node = (Get-Command node.exe).Source
    $vite = Join-Path $masterFolder 'node_modules/vite/bin/vite.js'
    if (-not (Test-Path -LiteralPath $vite)) { throw 'Install dependencies with npm ci in Master-Design-Lab first.' }
    Start-Process -FilePath $node -ArgumentList @(('"' + $vite + '"'), '--host', '127.0.0.1', '--port', '5200', '--strictPort') -WorkingDirectory $masterFolder -WindowStyle Hidden -RedirectStandardOutput (Join-Path $masterFolder 'master-server.log') -RedirectStandardError (Join-Path $masterFolder 'master-server-error.log')
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        Start-Sleep -Milliseconds 500
        try { $identity = Invoke-RestMethod -Uri $identityUrl -TimeoutSec 1; if ($identity.id -eq 'gladiator-arena-master-design-lab') { $masterResponds = $true; break } } catch {}
    }
    if (-not $masterResponds) { throw 'The Master Design Lab did not start on port 5200. Check master-server-error.log.' }
}
Start-Process $masterUrl
