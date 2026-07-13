# melonDS Main RAM Export Patch

## Purpose

This patch is the shortest verified path from a running melonDS instance to the overlay's file-backed state source.

It adds an environment-variable controlled RAM exporter inside the Qt/SDL emulation frame loop. When enabled, melonDS writes Nintendo DS main RAM to a binary file every few frames.

The overlay can then consume the same file with:

```powershell
$env:SOULSILVER_ONLINE_RAM_SNAPSHOT_PATH="C:\path\to\mainram.bin"
corepack pnpm --filter @soulsilver-online/addon start
```

## Patch

Patch file:

```text
research/patches/melonds-mainram-export.patch
```

Target file in melonDS:

```text
src/frontend/qt_sdl/EmuThread.cpp
```

Hook location:

Immediately after `emuInstance->nds->RunFrame()` in the running emulation loop.

## Runtime Environment Variables

`SOULSILVER_ONLINE_MAINRAM_EXPORT_PATH`

Required. Full path to the RAM dump file melonDS should overwrite.

`SOULSILVER_ONLINE_MAINRAM_EXPORT_INTERVAL_FRAMES`

Optional. Defaults to `6`, meaning about ten exports per second at normal DS framerate. Set to `1` for every frame when debugging, or a larger number to reduce disk writes.

Example:

```powershell
$env:SOULSILVER_ONLINE_MAINRAM_EXPORT_PATH="C:\Users\ADMIN\Documents\Codex\soulsilver-mainram.bin"
$env:SOULSILVER_ONLINE_MAINRAM_EXPORT_INTERVAL_FRAMES="6"
```

## Build Status On This Machine

MSYS2 was installed with `winget`, the UCRT64 melonDS dependencies were installed with `pacman`, and patched melonDS built successfully at:

```text
..\work\external\melonDS\build\ucrt64-soulsilver\melonDS.exe
```

## Why This Hook

The Qt/SDL frontend already has direct access to `emuInstance->nds`, and melonDS exposes `NDS::MainRAM` plus `NDS::MainRAMMask`. Exporting after `RunFrame()` gives a coherent post-frame snapshot without needing unverified external process memory reading.

## Known Limitations

- This exports the whole emulated main RAM file, not decoded SoulSilver player state.
- It does not yet identify X/Y/map addresses.
- It is a local research patch, not an upstream-quality melonDS feature.
- File polling is good enough for the current overlay bridge, but later live integration should move to a cleaner IPC/shared-memory API.

## Verified Local Result

Patched melonDS successfully booted SoulSilver and wrote:

```text
work\local\mainram.bin
``` 

Observed size:

```text
4194304 bytes
``` 

That matches normal Nintendo DS main RAM size.

## Launcher Script

Use:

```powershell
.\research\scripts\launch-patched-melonds.ps1 -RomPath "C:\Users\ADMIN\Downloads\4840 - Pokemon - SoulSilver Version (v10) (E) (1).zip"
``` 

The script extracts the ROM into untracked `work\local\rom`, launches patched melonDS, and writes live main RAM to `work\local\mainram.bin`.

## Next Steps

1. Keep patched melonDS running with RAM export enabled.
2. Point the overlay at `work\local\mainram.bin` using `SOULSILVER_ONLINE_RAM_SNAPSHOT_PATH`.
3. Capture controlled movement snapshots and run the candidate analyzer to identify verified player coordinates.
4. Replace the fixture-compatible address map with verified SoulSilver offsets.

