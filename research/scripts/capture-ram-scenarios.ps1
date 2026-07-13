param(
  [Parameter(Mandatory = $true)]
  [ValidatePattern("^[a-z0-9][a-z0-9-]*$")]
  [string]$Experiment,

  [ValidateSet("u8", "u16le", "u32le")]
  [string]$Width = "u16le",

  [string]$ProjectRoot = "",

  [string]$RamExportPath = "",

  [int]$MaxCandidates = 50
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
  $ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
}

if ([string]::IsNullOrWhiteSpace($RamExportPath)) {
  $RamExportPath = Join-Path $ProjectRoot "work\local\mainram.bin"
}

function Copy-Snapshot {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Destination
  )

  if (!(Test-Path -LiteralPath $RamExportPath)) {
    throw "RAM export not found: $RamExportPath"
  }

  Copy-Item -LiteralPath $RamExportPath -Destination $Destination -Force
  $item = Get-Item -LiteralPath $Destination
  if ($item.Length -le 0) {
    throw "Snapshot is empty: $Destination"
  }
}

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$experimentDir = Join-Path $ProjectRoot "work\local\snapshots\ipge-v0a\$Experiment-$stamp"
New-Item -ItemType Directory -Force $experimentDir | Out-Null

Write-Host "SoulSilver Online snapshot capture"
Write-Host "Experiment: $Experiment"
Write-Host "RAM source:  $RamExportPath"
Write-Host "Output:      $experimentDir"
Write-Host ""
Write-Host "Recommended flow for player-x: before = stand still, after = move exactly one tile east/west and stop."
Write-Host "Recommended flow for player-y: before = stand still, after = move exactly one tile north/south and stop."
Write-Host "Use stable controls: avoid menus, battles, transitions, and NPC movement if possible."
Write-Host ""

$scenarios = New-Object System.Collections.Generic.List[object]
$index = 1

while ($true) {
  $name = Read-Host "Scenario name, or blank to finish"
  if ([string]::IsNullOrWhiteSpace($name)) {
    break
  }

  $expectation = Read-Host "Expectation: c = shouldChange, s = shouldStayStable"
  switch ($expectation.ToLowerInvariant()) {
    "c" { $expectationValue = "shouldChange" }
    "s" { $expectationValue = "shouldStayStable" }
    default { throw "Expectation must be c or s" }
  }

  $safeName = ($name.ToLowerInvariant() -replace "[^a-z0-9-]+", "-").Trim("-")
  if ([string]::IsNullOrWhiteSpace($safeName)) {
    throw "Scenario name must contain at least one letter or number."
  }

  $prefix = "{0:D3}-{1}" -f $index, $safeName
  $beforeFile = "$prefix-before.bin"
  $afterFile = "$prefix-after.bin"

  Read-Host "Set BEFORE state in melonDS, then press Enter"
  Copy-Snapshot -Destination (Join-Path $experimentDir $beforeFile)
  Write-Host "Captured $beforeFile"

  Read-Host "Set AFTER state in melonDS, then press Enter"
  Copy-Snapshot -Destination (Join-Path $experimentDir $afterFile)
  Write-Host "Captured $afterFile"

  $scenarios.Add([ordered]@{
    name = $safeName
    expectation = $expectationValue
    beforePath = $beforeFile
    afterPath = $afterFile
  })

  $index++
  Write-Host ""
}

if ($scenarios.Count -eq 0) {
  throw "No scenarios captured."
}

$manifest = [ordered]@{
  width = $Width
  maxCandidates = $MaxCandidates
  scenarios = $scenarios
}

$manifestPath = Join-Path $experimentDir "manifest.json"
$manifestJson = $manifest | ConvertTo-Json -Depth 8
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText($manifestPath, $manifestJson, $utf8NoBom)

Write-Host "Manifest written: $manifestPath"
Write-Host "Run analyzer:"
Write-Host "node packages\\tools\\dist\\snapshot-diff\\candidateAnalyzeCli.js `"$manifestPath`""



