# Milestone 3 - SoulSilver State Reader

Date: 2026-07-13

## Goal

Design a modular state reader capable of exposing high-level SoulSilver state without guessing real memory addresses.

This milestone builds the reader shape only. It must compile and run against fixture memory, while unresolved fields remain explicit research placeholders.

## State Surface

Player state:

- X coordinate
- Y coordinate
- Facing direction
- Current map
- Running state
- Movement state

Game state:

- Battle state
- Menu state
- Save state

## Address Policy

No production address map exists yet for Pokemon SoulSilver `IPGE` ROM version `0x0A`.

The code therefore uses `SoulSilverAddressMap` entries that can be either:

- `resolved`: a memory address plus read width and decode strategy.
- `unresolved`: a required research placeholder.

The default exported map is unresolved by design. Tests may build a fake resolved map for fixture bytes.

## Design Decisions

- `SoulSilverStateReader` depends on `MemoryProvider`, not on Delta, melonDS, Electron, or files.
- Field decoding is centralized so raw memory reads do not leak into UI or networking layers.
- Missing addresses return `ResearchRequired` values instead of silently returning `0` or `unknown`.
- The reader supports partial maps so future reverse engineering can promote one field at a time.

## Non-Goals

- No live emulator integration.
- No real SoulSilver memory addresses.
- No memory writes.
- No networking.
- No ghost rendering.

## Completion Criteria

- Shared package compiles under strict TypeScript.
- Tests prove unresolved fields are explicit.
- Tests prove fixture-backed resolved fields decode correctly.
- No `any` types are introduced.
