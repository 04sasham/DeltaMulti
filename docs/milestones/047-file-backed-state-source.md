# Milestone 4.7 - File-Backed State Source

## Outcome

The debug overlay can now read local player state from a binary snapshot file instead of always using generated fixture movement. This is the bridge between the current overlay multiplayer prototype and real emulator RAM capture.

The snapshot source is selected with environment variables:

```powershell
$env:SOULSILVER_ONLINE_RAM_SNAPSHOT_PATH="C:\path\to\mainram.bin"
$env:SOULSILVER_ONLINE_ADDRESS_MAP_PATH="C:\path\to\address-map.json"
corepack pnpm --filter @soulsilver-online/addon start
```

If `SOULSILVER_ONLINE_ADDRESS_MAP_PATH` is omitted, the overlay uses the same small fixture-compatible layout as the generated fixture source. That keeps the file reader easy to smoke-test before verified SoulSilver addresses exist.

## Architecture

```text
Snapshot file -> SnapshotDebugStateSource -> FixtureMemoryProvider(read-only) -> SoulSilverStateReader -> DebugOverlaySnapshot -> Relay
```

The snapshot file is re-read on each overlay refresh. An external RAM dumper can overwrite the same file, and the overlay will pick up the new values without restarting.

## Address Map Format

The address map JSON mirrors `SoulSilverAddressMap`. Resolved fields use raw snapshot offsets and read widths of `1`, `2`, or `4`.

```json
{
  "player": {
    "x": { "kind": "resolved", "address": 0, "width": 2 },
    "y": { "kind": "resolved", "address": 2, "width": 2 },
    "facing": { "kind": "resolved", "address": 4, "width": 1 },
    "currentMap": { "kind": "resolved", "address": 5, "width": 4 },
    "isRunning": { "kind": "resolved", "address": 9, "width": 1 },
    "movement": { "kind": "resolved", "address": 10, "width": 1 }
  },
  "game": {
    "battle": { "kind": "resolved", "address": 11, "width": 1 },
    "menu": { "kind": "resolved", "address": 12, "width": 1 },
    "save": { "kind": "resolved", "address": 13, "width": 1 }
  }
}
```

## Design Decisions

- File-backed state lives in the Electron main process because it uses Node filesystem APIs.
- The shared package stays browser-safe and does not import `node:fs`.
- Snapshot memory is read-only to prevent accidental mutation of captured RAM files.
- Real SoulSilver addresses are still not guessed. This mode only consumes verified maps when we have them.

## Known Limitations

- This is not live emulator memory yet; it is live file polling.
- The default fixture-compatible layout is not a SoulSilver RAM layout.
- Bad or incomplete address maps intentionally fail loudly so we do not publish misleading state.

## Next Step

Build or patch a melonDS capture path that writes main RAM to the snapshot file while SoulSilver is running. Once that file updates, the existing overlay and relay path can publish real local movement.
