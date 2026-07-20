param(
  [string]$DisplayName = "Spectator",
  [string]$ProjectRoot = ""
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
  $ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
}

$env:SOULSILVER_ONLINE_RAM_SNAPSHOT_PATH = ""
$env:SOULSILVER_ONLINE_ADDRESS_MAP_PATH = ""
$env:SOULSILVER_ONLINE_PUBLISH_LOCAL_STATE = "0"
$env:SOULSILVER_ONLINE_DISPLAY_NAME = $DisplayName

Set-Location $ProjectRoot
corepack.cmd pnpm --filter @soulsilver-online/addon start