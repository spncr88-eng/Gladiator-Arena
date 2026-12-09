# Prepare canonical playable checkout + specialty worktrees on Windows.
# Never resets an existing local/play that has unpublished commits.
# Does not delete dirty work. No GitHub push.
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$Playable,
  [string]$WorktreeRoot = '',
  [string]$ExpectBranch = 'local/play',
  [string]$BaseRef = 'origin/playtest/live',
  [string[]]$Lanes = @('gameplay', 'cards', 'ui', 'components')
)

$ErrorActionPreference = 'Stop'

function Resolve-RepoPath([string]$Path) {
  return (Resolve-Path -LiteralPath $Path).Path
}

function Test-NpmInstallNeeded([string]$Repo) {
  $lock = Join-Path $Repo 'package-lock.json'
  $nm = Join-Path $Repo 'node_modules'
  $stamp = Join-Path $nm '.package-lock.json'
  if (-not (Test-Path -LiteralPath $nm)) { return $true }
  if (-not (Test-Path -LiteralPath $lock)) { return $false }
  if (-not (Test-Path -LiteralPath $stamp)) { return $true }
  $lockHash = (Get-FileHash -LiteralPath $lock -Algorithm SHA256).Hash
  $stampHash = (Get-FileHash -LiteralPath $stamp -Algorithm SHA256).Hash
  return ($lockHash -ne $stampHash)
}

$Playable = Resolve-RepoPath $Playable
if (-not $WorktreeRoot) {
  $WorktreeRoot = Join-Path (Split-Path -Parent $Playable) 'Gladiator-Arena-wt'
}

Write-Host "setup-local-play: playable=$Playable"
Write-Host "setup-local-play: worktrees=$WorktreeRoot"

Push-Location $Playable
try {
  & git fetch origin playtest/live
  if ($LASTEXITCODE -ne 0) { throw 'git fetch origin playtest/live failed' }

  $dirty = (& git status --porcelain | Out-String).Trim()
  if ($dirty) {
    Write-Host 'FAIL: playable checkout is dirty — preserve work; commit or move changes before setup.' -ForegroundColor Red
    & git status --short
    exit 1
  }

  # Ancestor matrix (merge-base --is-ancestor A B ⇒ A is ancestor of B, including A==B):
  # equal: both true | tip behind base: tip⊆base only | tip ahead: base⊆tip only | diverged: neither
  $localPlayExists = $( & git show-ref --verify --quiet "refs/heads/$ExpectBranch"; $LASTEXITCODE -eq 0 )
  if ($localPlayExists) {
    $tip = (& git rev-parse $ExpectBranch | Out-String).Trim()
    & git merge-base --is-ancestor $tip $BaseRef
    $tipIsAncestorOfBase = ($LASTEXITCODE -eq 0)
    & git merge-base --is-ancestor $BaseRef $tip
    $baseIsAncestorOfTip = ($LASTEXITCODE -eq 0)

    & git checkout $ExpectBranch
    if ($LASTEXITCODE -ne 0) { throw "checkout $ExpectBranch failed" }

    if ($tipIsAncestorOfBase -and $baseIsAncestorOfTip) {
      Write-Host "$ExpectBranch already matches $BaseRef — no fast-forward needed."
    } elseif ($tipIsAncestorOfBase -and -not $baseIsAncestorOfTip) {
      Write-Host "NOTE: $ExpectBranch is behind $BaseRef — fast-forward only (no reset)."
      & git merge --ff-only $BaseRef
      if ($LASTEXITCODE -ne 0) {
        Write-Host "FAIL: could not fast-forward $ExpectBranch to $BaseRef — left unchanged" -ForegroundColor Red
        exit 1
      }
    } elseif ($baseIsAncestorOfTip -and -not $tipIsAncestorOfBase) {
      Write-Host "NOTE: $ExpectBranch is ahead of $BaseRef with unpublished commits — preserving (no reset)."
      Write-Host "      Tip $tip"
    } else {
      Write-Host "NOTE: $ExpectBranch and $BaseRef have diverged — preserving local tip (no reset)."
      Write-Host "      Tip $tip — inspect before publishing."
    }
  } else {
    & git checkout -b $ExpectBranch $BaseRef
    if ($LASTEXITCODE -ne 0) { throw "create $ExpectBranch from $BaseRef failed" }
    Write-Host "Created $ExpectBranch at $BaseRef"
  }

  $head = (& git rev-parse --short HEAD | Out-String).Trim()
  Write-Host "Playable on $ExpectBranch @ $head"

  if (Test-NpmInstallNeeded $Playable) {
    Write-Host 'npm ci (playable; node_modules missing or package-lock changed)…'
    npm ci
    if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' }
  } else {
    Write-Host 'node_modules matches package-lock — skipping npm ci'
  }

  New-Item -ItemType Directory -Force -Path $WorktreeRoot | Out-Null
  foreach ($lane in $Lanes) {
    $path = Join-Path $WorktreeRoot $lane
    $branchName = "lane/$lane-pilot"
    if (Test-Path -LiteralPath $path) {
      Write-Host "Worktree path exists, reusing: $path"
      continue
    }
    $branchExists = $( & git show-ref --verify --quiet "refs/heads/$branchName"; $LASTEXITCODE -eq 0 )
    if ($branchExists) {
      & git worktree add $path $branchName
    } else {
      & git worktree add -b $branchName $path $ExpectBranch
    }
    if ($LASTEXITCODE -ne 0) { throw "worktree add failed for $lane" }
    Write-Host "Prepared lane $lane → $path ($branchName)"
  }

  Write-Host ''
  Write-Host 'Next (non-AI): start the game from playable:'
  Write-Host "  cd `"$Playable`""
  Write-Host '  npm run dev'
  Write-Host 'Open http://127.0.0.1:5173/?setup=multiplayer'
  Write-Host ''
  Write-Host 'Open specialty Agents Window chats pointed at:'
  foreach ($lane in $Lanes) {
    Write-Host ("  - {0}" -f (Join-Path $WorktreeRoot $lane))
  }
}
finally {
  Pop-Location
}
