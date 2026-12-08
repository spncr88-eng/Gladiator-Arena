# Open specialty lane worktrees in Cursor (Agent Window when supported).
# Portable: pass -WorktreeRoot. Does not create chats — Spencer starts each chat once.
[CmdletBinding()]
param(
  [string]$WorktreeRoot = 'C:\GameDevelopment\Gladiator-Arena-wt',
  [string[]]$Lanes = @('gameplay', 'cards'),
  [switch]$Classic
)

$ErrorActionPreference = 'Stop'

$cursorCmd = $null
foreach ($c in @(
  (Get-Command cursor.cmd -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source),
  "$env:LOCALAPPDATA\Programs\cursor\resources\app\bin\cursor.cmd",
  "$env:LOCALAPPDATA\Programs\cursor\Cursor.exe"
)) {
  if ($c -and (Test-Path -LiteralPath $c)) { $cursorCmd = $c; break }
}
if (-not $cursorCmd) {
  Write-Host 'FAIL: Cursor CLI not found. Install Cursor Desktop, then re-run.' -ForegroundColor Red
  exit 1
}

foreach ($lane in $Lanes) {
  $path = Join-Path $WorktreeRoot $lane
  if (-not (Test-Path -LiteralPath $path)) {
    Write-Host "FAIL: missing worktree $path" -ForegroundColor Red
    exit 1
  }
  $args = @('-n')
  if (-not $Classic) { $args += '--glass' }
  $args += $path
  Write-Host "Opening Cursor: $path"
  Start-Process -FilePath $cursorCmd -ArgumentList $args | Out-Null
  Start-Sleep -Milliseconds 800
}

Write-Host 'OK: opened lane folders. In each window, start one Agent chat if none exists yet.'
