param([string]$EditableFile)
$ErrorActionPreference = 'Stop'
$rulebookRoot = $PSScriptRoot
if (-not $EditableFile) { $EditableFile = Join-Path $rulebookRoot 'Gladiator-Arena-Editable.html' }
$runtimePackage = Get-ChildItem -LiteralPath 'C:\Program Files\WindowsApps' -Directory -Filter 'OpenAI.CodexPrimaryRuntime.*' | Sort-Object LastWriteTime -Descending | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'dependencies\node\bin\node.exe') } | Select-Object -First 1
if (-not $runtimePackage) { throw 'The bundled Codex runtime was not found. Open this project in Codex and ask it to refresh the rulebook pictures.' }
$runtimeRoot = Join-Path $runtimePackage.FullName 'dependencies'
$nodeExecutable = Join-Path $runtimeRoot 'node\bin\node.exe'
$pythonExecutable = Join-Path $runtimeRoot 'python\python.exe'
$env:NODE_PATH = Join-Path $runtimeRoot 'node\node_modules'
$popplerExecutable = Get-ChildItem -LiteralPath (Join-Path $runtimeRoot 'native\poppler') -Recurse -Filter 'pdftoppm.exe' | Select-Object -First 1
if (-not $popplerExecutable) { throw 'PDF rendering is unavailable in the bundled runtime.' }
Write-Host 'Exporting the saved editable rulebook...'
& $nodeExecutable (Join-Path $rulebookRoot 'source\export_rulebook.cjs') $EditableFile
if ($LASTEXITCODE -ne 0) { throw 'The rulebook export needs attention. Existing picture files have not been replaced.' }
Write-Host 'Rendering 200 dpi picture pages...'
& $popplerExecutable.FullName -r 200 -png (Join-Path $rulebookRoot 'Gladiator-Arena-Rulebook.pdf') (Join-Path $rulebookRoot 'pictures\page')
if ($LASTEXITCODE -ne 0) { throw 'Picture rendering failed.' }
& $pythonExecutable (Join-Path $rulebookRoot 'source\finish_export.py')
if ($LASTEXITCODE -ne 0) { throw 'The picture gallery could not be completed.' }
Write-Host 'Updated: Rulebook PDF, picture pages, gallery, and picture ZIP.'
