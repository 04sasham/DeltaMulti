# Milestone 2 - Memory Inspection Framework

Date: 2026-07-13

## Goal

Create a small, testable abstraction for emulator memory access.

This milestone must not read from Delta, melonDS, or the ROM directly. The implementation target is a fixture-backed provider that proves API shape, bounds behavior, endianness, and write safety before any live emulator adapter exists.

## Design

Memory access is split into three concepts:

- `MemoryAddress`: a branded numeric address.
- `AddressSpace`: where the address is meaningful.
- `MemoryProvider`: read/write operations over one address space.

The address-space split is required because Milestone 1 found two different access models:

- MelonDSDeltaCore currently exposes raw main-RAM offsets through `readMemoryAtAddress:size:`.
- melonDS itself also exposes ARM9 and ARM7 bus read/write methods.

Those are not interchangeable. A future adapter must say which address space it supports instead of quietly treating every number as the same kind of address.

## Initial Provider

`FixtureMemoryProvider` is an in-memory provider for tests and future state-reader fixtures.

It supports:

- `read8`, `read16`, `read32`
- `write8`, `write16`, `write32`
- little-endian reads and writes
- bounds checks
- read-only mode
- immutable snapshot export

## Non-Goals

- No emulator integration.
- No SoulSilver memory addresses.
- No networking.
- No Electron UI.
- No ROM or save parsing.

## Known Limitations

- The fixture provider models contiguous memory only.
- It does not model timing, CPU bus side effects, memory-mapped IO, DMA, or JIT invalidation.
- Write methods exist in the abstraction because the project will need them, but live write adapters remain blocked until a safe strategy is designed.

## Completion Criteria

- Shared package compiles under TypeScript strict mode.
- Unit tests cover reads, writes, bounds checks, endianness, read-only behavior, and snapshot immutability.
- No `any` types are introduced.
