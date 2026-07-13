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

As of this checkpoint:

- `cmake` is not installed or not on `PATH`.
- `msys2_shell.cmd` was not found on `PATH`.

melonDS Windows build instructions require MSYS2 or an equivalent CMake/vcpkg/Qt toolchain. We need one of those before this patch can be compiled locally.

## Why This Hook

The Qt/SDL frontend already has direct access to `emuInstance->nds`, and melonDS exposes `NDS::MainRAM` plus `NDS::MainRAMMask`. Exporting after `RunFrame()` gives a coherent post-frame snapshot without needing unverified external process memory reading.

## Known Limitations

- This exports the whole emulated main RAM file, not decoded SoulSilver player state.
- It does not yet identify X/Y/map addresses.
- It is a local research patch, not an upstream-quality melonDS feature.
- File polling is good enough for the current overlay bridge, but later live integration should move to a cleaner IPC/shared-memory API.

## Next Steps

1. Install/build melonDS with the required Windows toolchain.
2. Apply `research/patches/melonds-mainram-export.patch` to the local melonDS clone.
3. Launch patched melonDS with `SOULSILVER_ONLINE_MAINRAM_EXPORT_PATH` set.
4. Point the overlay at the same file with `SOULSILVER_ONLINE_RAM_SNAPSHOT_PATH`.
5. Capture controlled movement snapshots and run the candidate analyzer to identify verified player coordinates.
