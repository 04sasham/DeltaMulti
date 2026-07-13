# SoulSilver Online

Experimental research project for exploring whether Pokemon SoulSilver can support a real-time multiplayer layer when run through Delta Emulator.

This repository is intentionally milestone-driven. Milestone 1 is documentation-only research. Each milestone must compile and pass tests before the project moves forward.

## Status

Current milestone: Milestone 6 - Networking Layer / overlay multiplayer prototype.

No emulator hooks, memory addresses, ROM internals, or Delta APIs are assumed unless they are verified and documented.

## Repository Layout

```text
packages/
  addon/   Delta or emulator-adjacent integration layer, once a real integration path is verified.
  server/  Node.js WebSocket server in later milestones.
  shared/  Shared TypeScript contracts, protocol schemas, and domain types.
  tools/   Reverse-engineering and validation tools.
rom/       Local-only notes/placeholders. Do not commit ROMs, BIOS files, saves, or copyrighted assets.
docs/      Architecture and milestone documentation.
research/  Raw research notes, experiments, and source references.
tests/     Cross-package tests once code exists.
```

## Legal and Safety Boundaries

- Do not commit ROMs, BIOS files, save files, keys, or copyrighted game assets.
- Use only legally obtained personal files for local testing.
- Treat memory writing as unsafe until reversible write guards, backups, and test fixtures exist.
- Do not fabricate undocumented emulator APIs or game memory addresses.

## Milestones

1. Research: document Delta, emulator extension paths, ROM loading, save structure, existing hooks, and Nintendo DS memory layout.
2. Memory Inspection Framework: TypeScript interfaces for safe memory reads/writes.
3. SoulSilver State Reader: modular game-state reader with unresolved addresses represented as research-backed placeholders.
4. Debug Overlay: Electron window for live state values.
5. Memory Writing: guarded reversible writes.
6. Networking Layer: reusable WebSocket protocol.
7. Ghost Player System: one remote player, movement-only proof of concept.
8. Scalability: architecture for friends, lobbies, parties, battles, trading, chat, ROM hacks, and other Pokemon games.

## Research Entry Point

Start with [Milestone 1 Research](docs/milestones/01-research.md), then see [Milestone 6 Networking Layer](docs/milestones/06-networking-layer.md) for the current two-client overlay prototype.

## Running The Relay Prototype

```powershell
corepack pnpm --filter @soulsilver-online/server start
```

Then launch one or more overlay clients:

```powershell
$env:SOULSILVER_ONLINE_DISPLAY_NAME="Player A"
corepack pnpm --filter @soulsilver-online/addon start
```

The current prototype shows remote players in the Electron overlay map using fixture-backed local state. It does not yet inject remote players into SoulSilver itself.
