# Fixture Data Policy

Date: 2026-07-13

## Purpose

Define what fixture data is allowed in Git for SoulSilver Online tests.

## Allowed

- Tiny synthetic byte arrays created by hand.
- Minimal extracted byte windows when they are too small to reconstruct copyrighted content and are necessary to prove a decoder.
- JSON metadata describing ROM hashes, emulator commits, and experiment names.
- Candidate address notes without raw memory contents.

## Not Allowed

- ROM files.
- BIOS or firmware files.
- Save files.
- Save states.
- Full RAM dumps.
- Large contiguous memory windows from commercial games.
- Screenshots or assets extracted from the ROM.

## Preferred Test Shape

When a field is discovered, write tests like this:

```ts
const memory = new FixtureMemoryProvider({
  addressSpace: AddressSpace.RawMainRamOffset,
  bytes: Uint8Array.from([0x34, 0x12]),
  name: "synthetic-player-x",
});
```

Prefer synthetic values that demonstrate decoding behavior over real game bytes.

## Candidate Promotion Checklist

Before committing a new resolved SoulSilver field:

- Add a short research note with scenario names and observations.
- Add or update a unit test with synthetic fixture bytes.
- Document address space, width, endian behavior, and decode rules.
- Keep the production map scoped to the verified ROM profile.
- Do not include source dumps used to discover the field.
