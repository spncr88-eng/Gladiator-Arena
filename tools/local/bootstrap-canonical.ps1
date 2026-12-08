# Create or refresh a clean canonical Gladiator-Arena checkout outside OneDrive.
# Preserves existing checkouts (never deletes/resets them). No GitHub push.
[CmdletBinding()]
param(
  [string]$CanonicalRoot = 'C:\GameDevelopment\Gladiator-Arena',
  [string]$WorktreeRoot = 'C:\GameDevelopment\Gladiator-Arena-wt',
  [string]$RemoteUrl = 'https://github.com/spncr88-eng/Gladiator-Arena.git',
  [string]$BaseRef = 'origin/playtest/live',
  [switch]$SkipInventory
)

$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host '=== bootstrap-canonical ==='
Write-Host "Canonical: $CanonicalRoot"
Write-Host "Worktrees: $WorktreeRoot"

if (-not $SkipInventory) {
  $inventory = Join-Path $scriptDir 'inventory-checkouts.ps1'
  if (Test-Path -LiteralPath $inventory) {
    Write-Host ''
    Write-Host '--- inventory (existing Projects paths; read-only) ---'
    & $inventory
  }
}

$parent = Split-Path -Parent $CanonicalRoot
if (-not (Test-Path -LiteralPath $parent)) {
  New-Item -ItemType Directory -Force -Path $parent | Out-Null
  Write-Host "Created $parent"
}

if (-not (Test-Path -LiteralPath $CanonicalRoot)) {
  Write-Host "Cloning $RemoteUrl → $CanonicalRoot"
  & git clone $RemoteUrl $CanonicalRoot
  if ($LASTEXITCODE -ne 0) { throw 'git clone failed' }
} else {
  Write-Host "Canonical path already exists — reusing (no delete)."
}

$setup = Join-Path $scriptDir 'setup-local-play.ps1'
& $setup -Playable $CanonicalRoot -WorktreeRoot $WorktreeRoot -BaseRef $BaseRef
if ($LASTEXITCODE -ne 0) { throw 'setup-local-play failed' }

Write-Host ''
Write-Host 'Bootstrap complete. Canonical playable is ready under local/play.'
Write-Host 'Do not reset older checkouts under Projects/ or OneDrive — leave them as archives.'
