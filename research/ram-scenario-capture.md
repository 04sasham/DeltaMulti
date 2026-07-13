# RAM Scenario Capture Workflow

## Purpose

Capture controlled before/after main RAM snapshots from patched melonDS so the candidate analyzer can suggest possible SoulSilver state addresses.

## Prerequisites

1. Patched melonDS is running SoulSilver.
2. `work\local\mainram.bin` is updating.
3. The game is in a stable overworld state, not in a menu, battle, cutscene, save screen, or map transition.

## Capture Script

```powershell
.\research\scripts\capture-ram-scenarios.ps1 -Experiment player-x -Width u16le
```

The script copies the live RAM export into paired files and writes `manifest.json` beside them.

## Recommended Experiments

### player-x

Use `shouldChange` scenarios where only horizontal position changes:

- Stand still, capture before.
- Move exactly one tile east or west.
- Wait for movement to finish, capture after.

Use `shouldStayStable` scenarios where X should not change:

- Turn in place.
- Open and close a menu.
- Move vertically if testing X specifically.

### player-y

Use `shouldChange` scenarios where only vertical position changes:

- Stand still, capture before.
- Move exactly one tile north or south.
- Wait for movement to finish, capture after.

Use `shouldStayStable` scenarios where Y should not change:

- Turn in place.
- Open and close a menu.
- Move horizontally if testing Y specifically.

## Analyze

The capture script prints the exact command. It will look like:

```powershell
corepack pnpm --filter @soulsilver-online/tools candidate-analyze "work\local\snapshots\ipge-v0a\player-x-YYYYMMDD-HHMMSS\manifest.json"
```

The output is only candidate guidance. A candidate becomes verified only after it survives additional scenarios and is tested in the overlay through an address map.

## Safety

Do not commit files under `work\local\snapshots`. They are RAM dumps from a copyrighted game runtime.
