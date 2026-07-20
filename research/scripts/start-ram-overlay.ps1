param(
  [string]$DisplayName = "Player A",
  [string]$ProjectRoot = "",
  [string]$RamExportPath = "",
  [string]$AddressMapPath = ""
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
  $ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
}

if ([string]::IsNullOrWhiteSpace($RamExportPath)) {
  $RamExportPath = Join-Path $ProjectRoot "work\local\mainram.bin"
}

if ([string]::IsNullOrWhiteSpace($AddressMapPath)) {
  $AddressMapPath = Join-Path $ProjectRoot "research\address-maps\ipge-v0a-local-player-candidate.json"
}

if (!(Test-Path -LiteralPath $RamExportPath)) {
  throw "RAM export not found: $RamExportPath. Start patched melonDS first."
}

$env:SOULSILVER_ONLINE_RAM_SNAPSHOT_PATH = $RamExportPath
$env:SOULSILVER_ONLINE_ADDRESS_MAP_PATH = $AddressMapPath
$env:SOULSILVER_ONLINE_PUBLISH_LOCAL_STATE = "1"
$env:SOULSILVER_ONLINE_DISPLAY_NAME = $DisplayName

Set-Location $ProjectRoot
corepack.cmd pnpm --filter @soulsilver-online/addon start