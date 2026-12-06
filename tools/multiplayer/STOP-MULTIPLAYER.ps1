$ErrorActionPreference = 'Stop'
# Stop only this game's gateway and its tunnel. The Master on 5200 is preserved.
$processes = Get-CimInstance Win32_Process | Where-Object {
    ($_.Name -eq 'node.exe' -and $_.CommandLine -like '*tools/multiplayer/public-server.mjs*') -or
    ($_.Name -eq 'cloudflared.exe' -and $_.CommandLine -like '*http://127.0.0.1:5201*')
}
foreach ($process in $processes) { [System.Diagnostics.Process]::GetProcessById([int]$process.ProcessId).Kill() }
Write-Host 'Multiplayer stopped. Current rooms ended. Master Design Lab on 5200 is unchanged.'
