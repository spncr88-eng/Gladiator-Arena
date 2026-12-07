# Prepare canonical playable checkout + two specialty worktrees on Windows.
# Never resets an existing local/play that has unpublished commits.
# Does not delete dirty work. No GitHub push.
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$Playable,
  [string]$WorktreeRoot = '',
  [string]$ExpectBranch = 'local/play',
  [string]$BaseRef = 'origin/playtest/live',
  [string[]]$Lanes = @('gameplay', 'cards')
)

$ErrorActionPreference = 'Stop'

function Resolve-RepoPath([string]$Path) {
  return (Resolve-Path -LiteralPath $Path).Path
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

  $branch = (& git rev-parse --abbrev-ref HEAD | Out-String).Trim()
  $dirty = (& git status --porcelain | Out-String).Trim()
  if ($dirty) {
    Write-Host 'FAIL: playable checkout is dirty — preserve work; commit or move changes before setup.' -ForegroundColor Red
    & git status --short
    exit 1
  }

  $localPlayExists = (& git show-ref --verify --quiet "refs/heads/$ExpectBranch"; $LASTEXITCODE -eq 0)
  if ($localPlayExists) {
    $tip = (& git rev-parse $ExpectBranch | Out-String).Trim()
    & git merge-base --is-ancestor $tip $BaseRef
    $isAncestorOfBase = ($LASTEXITCODE -eq 0)
    & git merge-base --is-ancestor $BaseRef $tip
    $baseIsAncestor = ($LASTEXITCODE -eq 0)
    if (-not $baseIsAncestor) {
      Write-Host "NOTE: $ExpectBranch exists with commits not in $BaseRef — preserving it (no reset)."
      Write-Host "      Tip $tip — inspect before publishing. Checking it out as-is."
    } elseif (-not $isAncestorOfBase) {
      Write-Host "NOTE: $ExpectBranch is behind $BaseRef — fast-forward only (no reset)."
    }
    & git checkout $ExpectBranch
    if ($LASTEXITCODE -ne 0) { throw "checkout $ExpectBranch failed" }
    if ($baseIsAncestor -and -not $isAncestorOfBase) {
      & git merge --ff-only $BaseRef
      if ($LASTEXITCODE -ne 0) {
        Write-Host "FAIL: could not fast-forward $ExpectBranch to $BaseRef — left unchanged" -ForegroundColor Red
        exit 1
      }
    }
  } else {
    & git checkout -b $ExpectBranch $BaseRef
    if ($LASTEXITCODE -ne 0) { throw "create $ExpectBranch from $BaseRef failed" }
    Write-Host "Created $ExpectBranch at $BaseRef"
  }

  $head = (& git rev-parse --short HEAD | Out-String).Trim()
  Write-Host "Playable on $ExpectBranch @ $head"

  if (-not (Test-Path -LiteralPath (Join-Path $Playable 'node_modules'))) {
    Write-Host 'npm ci (playable)…'
    npm ci
    if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' }
  } else {
    Write-Host 'node_modules present — skipping npm ci'
  }

  New-Item -ItemType Directory -Force -Path $WorktreeRoot | Out-Null
  foreach ($lane in $Lanes) {
    $path = Join-Path $WorktreeRoot $lane
    $branchName = "lane/$lane-pilot"
    if (Test-Path -LiteralPath $path) {
      Write-Host "Worktree path exists, reusing: $path"
      continue
    }
    $branchExists = (& git show-ref --verify --quiet "refs/heads/$branchName"; $LASTEXITCODE -eq 0)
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
  Write-Host 'Open two local Agents Window chats pointed at:'
  foreach ($lane in $Lanes) {
    Write-Host ("  - {0}" -f (Join-Path $WorktreeRoot $lane))
  }
}
finally {
  Pop-Location
}
