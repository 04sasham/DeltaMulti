# RAM Snapshot Reverse-Engineering Plan

Date: 2026-07-13

## Purpose

Define a repeatable method for finding SoulSilver runtime state fields without guessing addresses.

Target ROM profile for first pass:

- Game: Pokemon SoulSilver
- Game code: `IPGE`
- ROM version: `0x0A`
- Inner ROM SHA-256: `94ad298c32bbcc623d042ca20f46cfcaa399a8e814260cc5645dfe5f4c167c17`

## Safety Rules

- Do not commit ROMs, saves, BIOS files, save states, or raw RAM dumps.
- Store local experimental artifacts outside Git, preferably under `work/local/` or another ignored path.
- Record hashes and metadata, not copyrighted data.
- Treat every discovered offset as a candidate until it survives repeated tests.
- Never promote a candidate address based on a single snapshot pair.
- Do not write memory during this phase.

## Snapshot Types

A useful snapshot set should include:

- `baseline`: player standing still after the scene is stable.
- `turn`: player changes facing direction without changing tiles.
- `step`: player moves exactly one tile.
- `run`: player moves while holding run.
- `map_change`: player enters/exits a building or route boundary.
- `menu_open`: player opens the menu.
- `menu_close`: player closes the menu.
- `battle_start`: transition into battle.
- `battle_end`: return to overworld.

Each capture should include a short metadata file describing what the player did.

## Recommended Local Layout

```text
work/local/snapshots/ipge-v0a/
  001-new-bark-standing/
    metadata.json
    mainram-before.bin
    mainram-after.bin
  002-turn-down-to-left/
    metadata.json
    mainram-before.bin
    mainram-after.bin
```

These files must remain untracked.

## Metadata Shape

```json
{
  "rom": {
    "gameCode": "IPGE",
    "romVersion": "0x0A",
    "sha256": "94ad298c32bbcc623d042ca20f46cfcaa399a8e814260cc5645dfe5f4c167c17"
  },
  "emulator": {
    "name": "melonDS or Delta fork",
    "versionOrCommit": "unknown"
  },
  "snapshot": {
    "scenario": "turn-down-to-left",
    "addressSpace": "rawMainRamOffset",
    "expectedChange": "facing changes; x/y/map remain stable",
    "notes": "Player is standing in New Bark Town."
  }
}
```

## Candidate Discovery Method

### Player X/Y

1. Capture `baseline` while standing still.
2. Move one tile east or west; capture `step`.
3. Move one tile north or south; capture another `step`.
4. Diff 8-bit, 16-bit little-endian, and 32-bit little-endian values.
5. Prefer candidates that change by small predictable deltas and remain stable during direction-only turns.
6. Reject candidates that change during unrelated animations, menu open/close, or battle transitions.

### Facing Direction

1. Capture before and after turning without moving.
2. Repeat for all four directions.
3. Prefer single-byte or small integer candidates with exactly four stable values.
4. Confirm the value does not change when opening a menu or standing idle.

### Current Map

1. Capture outside and inside a building.
2. Capture adjacent route/town transitions.
3. Prefer candidates that change at map boundaries and remain stable during tile movement within the same map.
4. Confirm against known map names only after the candidate behavior is stable.

### Running State

1. Capture walking movement.
2. Capture running movement in the same area and direction.
3. Compare candidates that differ only while the run input/state is active.
4. Separate input-held state from movement-mode state if both appear.

### Movement State

1. Capture standing idle, walking, running, biking, surfing, and transition frames when possible.
2. Avoid promoting frame-transient values until sampled across many frames.
3. Prefer values that explain a state machine rather than animation counters.

### Battle/Menu/Save State

1. Capture stable overworld.
2. Capture menu open/closed.
3. Capture battle transition and stable battle.
4. Save-state detection should wait until save parsing is understood; do not infer save state from incidental UI flags.

## Candidate Promotion Criteria

A candidate can move from `unresolved` to `resolved` only when:

- It is verified across at least three independent scenarios.
- It is stable across emulator restarts or save reloads.
- Its address space is known: raw main-RAM offset, ARM9 bus address, or ARM7 bus address.
- Its width and endianness are known.
- Its decode table is documented.
- A fixture test is added before changing the production address map.
- The docs record ROM profile compatibility.

## Output of This Phase

This phase should eventually produce:

- A small local snapshot diffing tool in `packages/tools`.
- Sanitized fixture bytes that do not contain copyrighted contiguous RAM dumps.
- Candidate notes in `research/`.
- Pull requests that promote one address-map field at a time.

## Current Status

No candidate SoulSilver runtime addresses have been promoted.
