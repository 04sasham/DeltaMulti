# Milestone 1 - Research

Date: 2026-07-13

Source inspection update: 2026-07-13

## Goal

Determine what is known, what is unknown, and what must be reverse engineered before writing runtime code for SoulSilver Online.

This milestone intentionally produces documentation only. The next milestone may define TypeScript interfaces, but it must not assume SoulSilver memory addresses or emulator write behavior unless those details are proven.

## Summary

Delta is a modular iOS emulator application written primarily in Swift. Nintendo DS support is provided through a Delta core wrapping melonDS. Public Delta documentation does not advertise an external plugin API for live memory inspection or runtime mutation.

Source inspection changes the risk profile: DeltaCore does include an optional bridge method for reading memory, and MelonDSDeltaCore implements it by reading from melonDS `NDS::MainRAM`. This is a real read-only integration point, but it is not a complete live-memory system. It reads a raw main-RAM offset, not a fully modeled ARM9/ARM7 bus address, and no equivalent public write method is exposed through DeltaCore.

For SoulSilver Online, the first technical risk is now narrower: prove that SoulSilver player/game state can be identified reliably inside main RAM, then decide whether write support should be implemented through a custom fork, Action Replay plumbing, or a lower-level melonDS research harness.

## Source Revisions Inspected

The source repositories were cloned under `work/external/` for local inspection only.

| Repository | Commit |
| --- | --- |
| Delta | `adee3c5c13a5fd944d0389cdbdd526cdcff2e6e6` |
| DeltaCore | `cb89f80456c0bdfe755296eed08b25a2e8ea02ee` |
| MelonDSDeltaCore | `eb9b07ec17307cfd4986cb607f8ee5f6492d73cb` |
| melonDS | `10a173b5536fc75cd93f8a3868349dad963542ef` |

## Findings

### Delta Architecture

Verified from Delta source:

- Delta is an iOS/iPadOS application for multiple classic systems.
- Delta supports Nintendo DS through MelonDSDeltaCore.
- Delta registers system cores at app startup. Nintendo DS resolves to `MelonDS.core` through the `System.ds` path.
- Delta checks for required DS BIOS/firmware files before launching DS games in the MelonDS core path.
- Delta is AGPLv3 licensed.

Implication: a production integration probably requires one of these routes:

- Fork Delta and/or MelonDSDeltaCore and add an explicit research/debug bridge.
- Build a separate research target around melonDS where memory inspection is easier, then port validated abstractions toward a Delta fork.
- Use save files or external artifacts only, which is insufficient for real-time multiplayer but useful for validation fixtures.

Rejected assumption: there is no verified public Delta plugin API for arbitrary live DS memory inspection.

Confirmed opportunity: there is a core bridge-level optional read method, so a Delta fork or in-app debugging path may be able to sample main RAM without inventing a brand-new emulator API.

### Emulator Extension Possibilities

Known extension candidates:

- DeltaCore-level integration, because `EmulatorBridging` is the boundary between the app and cores.
- MelonDSDeltaCore-level integration, closest to DS frame lifecycle and emulated memory.
- Upstream melonDS research harness for desktop memory-map experiments.
- Save-state introspection for snapshots and fixtures.
- Action Replay plumbing as prior art for memory writes, not as the main architecture.

Confirmed source details:

- `DeltaCore/Cores/EmulatorBridging.swift` defines optional `readMemory(at:size:)`.
- `DeltaCore/Emulator Core/EmulatorCore.swift` calls `runFrame(processVideo:)` in the game loop and invokes `updateHandler` after frame processing.
- `MelonDSDeltaCore/Bridge/MelonDSEmulatorBridge.mm` implements `readMemoryAtAddress:size:` by returning bytes from `NDS::MainRAM + address` after checking `NDS::MainRAM != NULL` and `address + size <= 0x1000000`.
- `MelonDSEmulatorBridge.mm` loads DS ROM data with `NDS::LoadCart(...)`, calls `NDS::SetupDirectBoot(...)`, advances frames with `NDS::RunFrame()`, loads game saves with `NDS::LoadSave(...)`, and serializes save states with `NDS::DoSavestate(...)`.
- MelonDSDeltaCore uses melonDS Action Replay support through `AREngine::SetCodeFile(...)`.

Unknowns:

- Whether Delta app code currently calls `readMemory(at:size:)` anywhere. The inspected source suggests it is available but not used by the standard UI.
- Whether Delta's app sandbox, App Store constraints, and iOS process model permit a local debug bridge suitable for research.
- Whether changes can be distributed practically without maintaining a custom Delta fork.
- Whether reading `NDS::MainRAM` by raw offset is enough for all SoulSilver state fields.
- Whether write support should use a new bridge method, melonDS bus writes, or Action Replay code paths.

Required next research:

- Build Delta locally before modifying it.
- Document AGPL obligations before distributing modified binaries.
- Trace app-level access to the optional memory read hook, if any.
- Prototype a read-only adapter against a fixture first, then against the `readMemory` bridge in a forked/debug build.

### ROM Loading Process

Known:

- Nintendo DS ROMs are loaded by the emulator core from user-provided game files.
- Delta handles game library management and delegates emulation to system cores through DeltaCore.
- MelonDSDeltaCore reads the ROM into `NSData`, then passes bytes to `NDS::LoadCart(...)`.
- If cartridge loading succeeds, MelonDSDeltaCore calls `NDS::SetupDirectBoot(...)`.
- HGSS ROM contents include NARC/file-system resources documented by the ROM hacking community.

Unknowns:

- Exact Delta import/storage paths on current iOS versions.
- Whether DeltaCore exposes loaded ROM metadata to app-level code in enough detail for per-game adapters.

Required next research:

- Inspect Delta game import code and database models in more detail.
- Confirm how Delta identifies DS games and whether title/game codes are accessible at runtime.

### Save File Structure

Known:

- Project Pokemon maintains Generation 4 technical documentation, including HGSS Save Structure and Pokemon NDS save checksums.
- Save data is valuable for offline validation, state bootstrapping, and test fixtures.
- MelonDSDeltaCore loads saves with `NDS::LoadSave(...)` and receives save writes through melonDS platform callbacks.

Important limitation:

- Save-file offsets are not equivalent to live RAM addresses. They should not be used as live-memory addresses without runtime correlation.

Required next research:

- Create small legally obtained save fixtures.
- Verify save size, active save block selection, checksums, and player/map fields against documented HGSS save structure.
- Build read-only parsers with golden tests before any write support.

### Local ROM Metadata

The user-approved local ROM archive was inspected for metadata only. It was not copied into the repository and was not extracted into the project.

Archive path:

```text
C:\Users\ADMIN\Downloads\4840 - Pokemon - SoulSilver Version (v10) (E) (1).zip
```

| Field | Value |
| --- | --- |
| ZIP SHA-256 | `F9F0B45659A7A4547B69BE2A60D5BCE03D48DCAB73C948BA591E4E376BAD1E16` |
| Inner file | `4840 - Pokemon - SoulSilver Version (v10) (E).nds` |
| Inner ROM size | `134217728` bytes |
| Inner ROM SHA-256 | `94ad298c32bbcc623d042ca20f46cfcaa399a8e814260cc5645dfe5f4c167c17` |
| DS header title | `POKEMON SS` |
| DS header game code | `IPGE` |
| DS header maker code | `01` |
| DS header unit code | `0x00` |
| DS header device size | `0x0A` |
| DS header ROM version | `0x0A` |
| DS header flags | `0x00` |

Interpretation:

- `IPGE` identifies this as Pokemon SoulSilver, European region.
- `0x0A` matches the filename's `v10` marker.
- This metadata is enough to create a future compatibility profile without storing copyrighted content.

### Existing Emulator Hooks

Verified hooks and user-facing features:

- Save states.
- Cheat codes, including DS Action Replay support.
- Controller input mapping.
- Fast-forward.
- DS microphone support.
- WFC-related notifications and settings in the Delta/MelonDSDeltaCore integration.
- Optional read-only memory access in the DeltaCore bridge.

Most of these are user-facing features, not stable external developer APIs. The optional memory read method is a real internal bridge hook, but it should still be treated as an implementation detail until a supported integration strategy exists.

Potential leverage:

- Cheat support may reveal existing write paths.
- Save states may reveal serialization boundaries.
- `EmulatorCore.updateHandler` can be used as a conceptual model for polling after frames in a fork or debug build.

Required next research:

- Inspect cheat application timing more deeply.
- Inspect save-state serialization and whether it contains raw RAM regions in a convenient form.
- Identify the safest point in the frame lifecycle for read snapshots.

### Nintendo DS Memory Layout

Known high-level architecture:

- Nintendo DS has ARM9 and ARM7 CPUs with separate responsibilities and shared hardware resources.
- Live game state for a commercial DS title may involve main RAM, work RAM, overlays, heap allocations, and game-specific structs.
- Public hardware documentation such as GBATEK documents DS memory maps and registers, but game-specific player/map fields still require reverse engineering.
- melonDS defines `MainRAMMaxSize` as `0x1000000`.
- melonDS maps ARM9 main RAM over the `0x02000000` region in its timing setup.
- melonDS exposes ARM9 and ARM7 read/write methods in `NDS.h`, including `ARM9Read8/16/32`, `ARM9Write8/16/32`, `ARM7Read8/16/32`, and `ARM7Write8/16/32`.
- The current MelonDSDeltaCore read hook bypasses those bus methods and reads directly from the main RAM backing pointer by raw offset.

Important limitations:

- Hardware memory maps do not tell us where SoulSilver stores player coordinates, map IDs, battle state, menu state, or movement flags.
- Raw main-RAM offsets and ARM9 bus addresses are not the same representation. The project must model the difference explicitly.

Required next research:

- Use a desktop melonDS/debugger-oriented environment first.
- Find candidate RAM fields by controlled experiments: save standing position, move one tile, compare RAM snapshots, repeat across maps and scenes.
- Confirm candidates across resets, map transitions, indoor/outdoor areas, battle transitions, menus, and different saves.
- Record region/version/build compatibility for `IPGE` ROM version `0x0A` first.

## Proposed Architecture Direction

Milestone 2 should define memory abstractions without depending on Delta:

```text
MemoryProvider
  read8(address)
  read16(address)
  read32(address)
  write8(address, value)
  write16(address, value)
  write32(address, value)

MemoryRegion
  name
  address range
  permissions
  source CPU/bus, if known

AddressSpace
  rawMainRamOffset
  arm9Bus
  arm7Bus

EmulatorRuntime
  lifecycle state
  current game identity
  frame/tick subscription, if supported
```

Implementation-specific adapters can come later:

- `FixtureMemoryProvider`
- `DeltaCoreMainRamMemoryProvider`
- `MelonDsResearchMemoryProvider`
- `SaveStateSnapshotMemoryProvider`

The fixture provider should be first because it lets state readers and tests compile before live emulator access is solved.

## Milestone 1 Decision

Proceed to Milestone 2.

Rationale:

- A real read-only memory hook exists in DeltaCore/MelonDSDeltaCore.
- melonDS exposes lower-level bus read/write methods for a research harness.
- ROM metadata can identify the local test revision without committing the ROM.
- No SoulSilver state addresses have been guessed.
- No safe write path has been accepted yet.

Milestone 2 must produce interfaces and fixture-backed tests first. The first concrete provider should model raw main-RAM offsets because that is what MelonDSDeltaCore currently exposes. The interfaces should reserve an address-space concept for future ARM9/ARM7 bus-aware providers.

## Folder Structure

```text
soulsilver-online/
  packages/
    addon/
    server/
    shared/
    tools/
  rom/
  docs/
    milestones/
      01-research.md
  research/
    sources.md
  tests/
```

## Design Decisions

- Documentation-only first milestone because unverified game addresses would contaminate the architecture.
- TypeScript monorepo remains the target, but no runtime code is introduced until Milestone 2.
- Delta integration is treated as an adapter, not as the domain model.
- SoulSilver-specific state is treated as one game adapter, not as the networking protocol.
- ROMs and saves remain local-only and outside version control.
- Memory abstractions must distinguish raw main-RAM offsets from ARM9/ARM7 bus addresses.

## Known Limitations

- No live memory access has been implemented in this repository.
- No SoulSilver runtime addresses are known.
- Delta, DeltaCore, MelonDSDeltaCore, and melonDS source have been inspected locally, but no fork has been built.
- iOS distribution constraints are unresolved.
- Delta's public documentation does not advertise an external plugin system for this use case.
- The discovered memory hook is read-only and internal to the core bridge.
- The discovered memory hook reads raw main-RAM offsets, not generalized DS bus addresses.
- The project cannot render ghost players until game-state and rendering/memory-write mechanisms are proven.

## Future Improvements

- Add `docs/milestones/02-memory-inspection.md` before writing Milestone 2 code.
- Add a legal/release document covering AGPL obligations and ROM ownership.
- Add a repeatable RAM-diffing methodology with desktop emulator fixtures.
- Add a compatibility matrix for SoulSilver regions and revisions.
- Add diagrams once real adapter boundaries are confirmed.

## Sources

- Delta repository: https://github.com/rileytestut/Delta
- DeltaCore repository: https://github.com/rileytestut/DeltaCore
- MelonDSDeltaCore repository: https://github.com/rileytestut/MelonDSDeltaCore
- melonDS repository: https://github.com/melonDS-emu/melonDS
- Project Pokemon HGSS File System: https://projectpokemon.org/home/docs/gen-4/hgss-file-system-r21/
- Project Pokemon HGSS Save Structure: https://projectpokemon.org/home/docs/gen-4/hgss-save-structure-r76/
- Project Pokemon HGSS Map List: https://projectpokemon.org/home/docs/gen-4/hgss-map-list-r27/
- Project Pokemon Generation 4 PKM Structure: https://projectpokemon.org/home/docs/gen-4/pkm-structure-r65/
- GBATEK Nintendo DS hardware reference: https://problemkaputt.de/gbatek.htm
