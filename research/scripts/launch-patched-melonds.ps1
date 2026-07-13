param(
  [Parameter(Mandatory = $true)]
  [string]$RomPath,

  [string]$ZipEntry = "4840 - Pokemon - SoulSilver Version (v10) (E).nds",

  [string]$ProjectRoot = "",

  [string]$MelonDsExe = "",

  [string]$RamExportPath = "",

  [int]$ExportIntervalFrames = 6
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
  $ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
}

if ([string]::IsNullOrWhiteSpace($MelonDsExe)) {
  $MelonDsExe = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..\work\external\melonDS\build\ucrt64-soulsilver\melonDS.exe")).Path
}

if ([string]::IsNullOrWhiteSpace($RamExportPath)) {
  $RamExportPath = Join-Path $ProjectRoot "work\local\mainram.bin"
}

$romToLaunch = $RomPath
if ([System.IO.Path]::GetExtension($RomPath).Equals(".zip", [System.StringComparison]::OrdinalIgnoreCase)) {
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $extractDir = Join-Path $ProjectRoot "work\local\rom"
  New-Item -ItemType Directory -Force $extractDir | Out-Null

  $archive = [System.IO.Compression.ZipFile]::OpenRead($RomPath)
  try {
    $entry = $archive.Entries | Where-Object { $_.FullName -eq $ZipEntry } | Select-Object -First 1
    if ($null -eq $entry) {
      throw "ZIP entry not found: $ZipEntry"
    }

    $romToLaunch = Join-Path $extractDir $ZipEntry
    [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $romToLaunch, $true)
  } finally {
    $archive.Dispose()
  }
}

$melonDsDirectory = Split-Path -Path $MelonDsExe -Parent
if ([string]::IsNullOrWhiteSpace($melonDsDirectory)) {
  throw "Could not determine melonDS working directory from: $MelonDsExe"
}

New-Item -ItemType Directory -Force (Split-Path $RamExportPath) | Out-Null
$env:PATH = "C:\msys64\ucrt64\bin;C:\msys64\usr\bin;$env:PATH"
$env:SOULSILVER_ONLINE_MAINRAM_EXPORT_PATH = $RamExportPath
$env:SOULSILVER_ONLINE_MAINRAM_EXPORT_INTERVAL_FRAMES = $ExportIntervalFrames.ToString()

$arguments = "`"$romToLaunch`""
Start-Process -FilePath $MelonDsExe -ArgumentList $arguments -WorkingDirectory $melonDsDirectory

Write-Host "Started patched melonDS"
Write-Host "ROM: $romToLaunch"
Write-Host "RAM export: $RamExportPath"
Write-Host "Interval frames: $ExportIntervalFrames"
