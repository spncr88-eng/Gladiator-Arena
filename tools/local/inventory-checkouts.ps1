# Read-only: compare candidate playable checkouts. Never resets or deletes.
[CmdletBinding()]
param(
  [string[]]$Paths = @(
    'C:\Users\spncr\Projects\Gladiator-Arena',
    (Join-Path $env:USERPROFILE 'Projects\Gladiator-Arena')
  )
)

$ErrorActionPreference = 'Continue'
$rows = @()

foreach ($raw in $Paths) {
  $row = [ordered]@{
    Input           = $raw
    Exists          = $false
    FullName        = ''
    ReparseTarget   = ''
    HasGit          = $false
    GitCommonDir    = ''
    Branch          = ''
    HeadShort       = ''
    Dirty           = ''
    Worktrees       = ''
    NodeModules     = $false
  }
  if (-not (Test-Path -LiteralPath $raw)) {
    $rows += [pscustomobject]$row
    continue
  }
  $item = Get-Item -LiteralPath $raw
  $full = $item.FullName
  $row.Exists = $true
  $row.FullName = $full
  if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
    $row.ReparseTarget = [string]$item.Target
  }
  $gitMarker = Join-Path $full '.git'
  $row.HasGit = Test-Path -LiteralPath $gitMarker
  if ($row.HasGit) {
    $common = & git -C $full rev-parse --path-format=absolute --git-common-dir 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $common) {
      $common = & git -C $full rev-parse --git-common-dir 2>$null
    }
    $row.GitCommonDir = (($common | Out-String).Trim())
    $row.Branch = ((& git -C $full rev-parse --abbrev-ref HEAD) | Out-String).Trim()
    $row.HeadShort = ((& git -C $full rev-parse --short HEAD) | Out-String).Trim()
    $dirty = ((& git -C $full status --porcelain) | Out-String).Trim()
    $row.Dirty = if ($dirty) { 'yes' } else { 'no' }
    $row.Worktrees = ((& git -C $full worktree list) | Out-String).Trim()
    $row.NodeModules = Test-Path -LiteralPath (Join-Path $full 'node_modules')
  }
  $rows += [pscustomobject]$row
}

$rows | Format-List *

$existing = $rows | Where-Object { $_.Exists -and $_.HasGit }
if ($existing.Count -ge 2) {
  $a = $existing[0]
  $b = $existing[1]
  $samePath = ($a.FullName -eq $b.FullName)
  $sameGit = ($a.GitCommonDir -and $a.GitCommonDir -eq $b.GitCommonDir)
  if ($samePath -or $sameGit) {
    Write-Host 'VERDICT: SAME_CHECKOUT'
  } else {
    Write-Host 'VERDICT: SEPARATE_CHECKOUTS'
  }
} elseif ($existing.Count -eq 1) {
  Write-Host "VERDICT: SINGLE_CHECKOUT @ $($existing[0].FullName)"
} else {
  Write-Host 'VERDICT: NO_GIT_CHECKOUT_FOUND'
}
