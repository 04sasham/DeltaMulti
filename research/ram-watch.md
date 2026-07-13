# Live RAM Watch Workflow

`ram-watch` prints selected RAM values whenever they change. It is for fast reverse-engineering while patched melonDS is exporting `mainram.bin`.

## Build

```powershell
corepack pnpm --filter @soulsilver-online/tools build
```

## Watch Verified Player Coordinate Candidates

```powershell
node packages\tools\dist\ram-watch\cli.js work\local\mainram.bin x:1942910:u16le y:1942918:u16le x2:1943262:u16le y2:1943270:u16le x3:1943286:u16le y3:1943294:u16le
```

## Facing Research

Stand still, run the watcher over a candidate window, then turn without walking. A true facing field should change when the avatar turns and should remain stable while standing still in the same direction.

Initial capture targets:

- Face down.
- Face left.
- Face right.
- Face up.

## Map Research

Watch candidates while crossing a door, route transition, or building transition. A true current-map field should change on map transition and remain stable while walking within a map.

Do not promote a value into an address map until it is verified across at least two transitions.