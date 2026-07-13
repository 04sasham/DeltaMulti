# Milestone 6 - Networking Layer

## Outcome

Milestone 6 adds a reusable WebSocket relay and protocol surface for multiplayer presence. It deliberately stays game-agnostic: packets describe peers, positions, joins, leaves, and heartbeats rather than SoulSilver-specific mechanics.

This milestone also connects the Electron debug overlay to the relay. When two overlay instances connect to the same relay, each instance publishes its local fixture-backed player pose and renders remote players on the shared map panel.

## Folder Structure

```text
packages/shared/src/protocol/
  index.ts
  packets.ts
  packets.test.ts
  types.ts

packages/server/src/
  index.ts

packages/addon/src/main/
  multiplayerDebugClient.ts
  multiplayerDebugStateSource.ts

packages/addon/src/renderer/
  index.html
  renderer.ts
  styles.css
```

## Architecture

The transport is split into three parts:

1. `@soulsilver-online/shared` owns packet contracts, serialization, parsing, and protocol versioning.
2. `@soulsilver-online/server` owns relay behavior and server-authoritative peer ids.
3. `@soulsilver-online/addon` owns local state publication and remote-player display.

The server does not know about Nintendo DS memory, maps, sprites, battles, or trades. It relays generic player poses and presence events.

## Packet Types

- `ClientHello`
- `ServerWelcome`
- `PlayerJoined`
- `PlayerLeft`
- `PlayerPosition`
- `Heartbeat`

## Run Instructions

Start the relay:

```powershell
corepack pnpm --filter @soulsilver-online/server start
```

Start an overlay client:

```powershell
$env:SOULSILVER_ONLINE_DISPLAY_NAME="Player A"
corepack pnpm --filter @soulsilver-online/addon start
```

Start a second overlay client in another terminal:

```powershell
$env:SOULSILVER_ONLINE_DISPLAY_NAME="Player B"
corepack pnpm --filter @soulsilver-online/addon start
```

Both clients should show `connected` and render a remote marker when they are on the same fixture map.
Start a receive-only spectator overlay:

```powershell
$env:SOULSILVER_ONLINE_DISPLAY_NAME="Spectator"
$env:SOULSILVER_ONLINE_PUBLISH_LOCAL_STATE="0"
corepack pnpm --filter @soulsilver-online/addon start
```

The spectator still connects to the relay and renders remote players, but it does not publish its local fixture position. This keeps fixture movement from masquerading as another real player while RAM-backed state is being tested.

## Verification

- `corepack pnpm -r check`
- Local two-client WebSocket smoke test passed: client B received client A's relayed position, and the relay replaced the client-supplied peer id with the server-authoritative peer id.

## Design Decisions

- The protocol is generic so future features can add capabilities without coupling the transport to SoulSilver internals.
- Peer ids are assigned by the server to avoid trusting client-supplied identity.
- The addon continues to work offline by falling back to fixture state while reconnecting.
- Remote rendering is intentionally overlay-only for now. No in-game sprite injection is claimed or attempted.

## Known Limitations

- Local player state still comes from the fixture state source, not verified SoulSilver RAM addresses.
- Remote players render in the Electron overlay map, not inside the Nintendo DS game world.
- The relay is in-memory only. There are no rooms, auth, persistence, rate limits, or production hardening yet.
- Packet validation is intentionally lightweight and should become schema-backed before public servers.

## Future Improvements

- Add rooms/lobbies while keeping packets game-neutral.
- Add a `SnapshotMemoryProvider` or live emulator memory provider once RAM capture is verified.
- Add interpolation and stale-peer handling for smoother remote movement.
- Add integration tests around joins/leaves and malformed packet handling.
- Convert the overlay remote marker into a true ghost-player injection path only after verified render hooks exist.
