# Research Sources

This file tracks sources used by the project. A source listed here does not imply that every detail has been independently verified.

## Emulator Source Revisions Inspected

The following repositories were cloned under `work/external/` for Milestone 1 source inspection.

| Repository | URL | Commit |
| --- | --- | --- |
| Delta | https://github.com/rileytestut/Delta | `adee3c5c13a5fd944d0389cdbdd526cdcff2e6e6` |
| DeltaCore | https://github.com/rileytestut/DeltaCore | `cb89f80456c0bdfe755296eed08b25a2e8ea02ee` |
| MelonDSDeltaCore | https://github.com/rileytestut/MelonDSDeltaCore | `eb9b07ec17307cfd4986cb607f8ee5f6492d73cb` |
| melonDS | https://github.com/melonDS-emu/melonDS | `10a173b5536fc75cd93f8a3868349dad963542ef` |

## Hardware and Game References

- GBATEK: https://problemkaputt.de/gbatek.htm
- HGSS File System: https://projectpokemon.org/home/docs/gen-4/hgss-file-system-r21/
- HGSS Save Structure: https://projectpokemon.org/home/docs/gen-4/hgss-save-structure-r76/
- HGSS Map List: https://projectpokemon.org/home/docs/gen-4/hgss-map-list-r27/
- HGSS Map Structure: https://projectpokemon.org/home/docs/gen-4/map-structure-r29/
- Generation 4 PKM Structure: https://projectpokemon.org/home/docs/gen-4/pkm-structure-r65/
- Pokemon NDS Save File Checksum: https://projectpokemon.org/home/docs/gen-4/pokemon-nds-save-file-checksum-r23/

## Internal Research Docs

- RAM Snapshot Reverse-Engineering Plan: `research/ram-snapshot-plan.md`
- Fixture Data Policy: `research/fixture-data-policy.md`

## Local ROM Metadata

The user-approved local ROM archive was inspected for metadata only. It was not copied into the repository and was not extracted into the project.

| Field | Value |
| --- | --- |
| Archive path | `C:\Users\ADMIN\Downloads\4840 - Pokemon - SoulSilver Version (v10) (E) (1).zip` |
| ZIP SHA-256 | `F9F0B45659A7A4547B69BE2A60D5BCE03D48DCAB73C948BA591E4E376BAD1E16` |
| Inner file | `4840 - Pokemon - SoulSilver Version (v10) (E).nds` |
| Inner ROM size | `134217728` bytes |
| Inner ROM SHA-256 | `94ad298c32bbcc623d042ca20f46cfcaa399a8e814260cc5645dfe5f4c167c17` |
| DS header title | `POKEMON SS` |
| DS header game code | `IPGE` |
| DS header ROM version | `0x0A` |

## Research Questions

- Can SoulSilver player position and map state be identified reliably from raw main-RAM offsets exposed by MelonDSDeltaCore?
- Do any required state fields require ARM9/ARM7 bus-aware reads instead of raw main-RAM slices?
- Can DeltaCore expose safe read-only snapshots without disturbing emulation timing?
- Should write support be a custom bridge, a melonDS research harness, or guarded Action Replay plumbing?
- Can save states provide deterministic fixtures for state-reader tests?
- Which SoulSilver regions/revisions should be supported after `IPGE` ROM version `0x0A`?

## Local melonDS RAM Export Patch

- [melonDS Main RAM Export Patch](melonds-mainram-export.md)
- [Patch file](patches/melonds-mainram-export.patch)

Status: patch applies cleanly to the local melonDS clone, but this machine does not currently have the Windows melonDS build toolchain available (`cmake` and MSYS2 were not found on PATH).

## Local RAM Scenario Capture

- [RAM Scenario Capture Workflow](ram-scenario-capture.md)
- [Capture script](scripts/capture-ram-scenarios.ps1)
