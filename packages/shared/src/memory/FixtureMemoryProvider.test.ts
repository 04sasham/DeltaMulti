import { describe, expect, it } from "vitest";

import {
  AddressSpace,
  FixtureMemoryProvider,
  MemoryAccess,
  MemoryAccessError,
  byte,
  memoryAddress,
  uint16,
  uint32,
} from "./index.js";

function createProvider(bytes: number[], access = MemoryAccess.ReadWrite): FixtureMemoryProvider {
  return new FixtureMemoryProvider({
    access,
    addressSpace: AddressSpace.RawMainRamOffset,
    bytes: Uint8Array.from(bytes),
    name: "fixture-main-ram",
  });
}

describe("FixtureMemoryProvider", () => {
  it("reads little-endian values", () => {
    const provider = createProvider([0x12, 0x34, 0x56, 0x78]);

    expect(provider.read8(memoryAddress(0))).toBe(byte(0x12));
    expect(provider.read16(memoryAddress(0))).toBe(uint16(0x3412));
    expect(provider.read32(memoryAddress(0))).toBe(uint32(0x78563412));
  });

  it("writes little-endian values", () => {
    const provider = createProvider([0, 0, 0, 0]);

    provider.write16(memoryAddress(0), uint16(0x1234));
    provider.write32(memoryAddress(0), uint32(0xaabbccdd));
    provider.write8(memoryAddress(3), byte(0xee));

    expect(Array.from(provider.snapshot())).toEqual([0xdd, 0xcc, 0xbb, 0xee]);
  });

  it("supports non-zero region starts", () => {
    const provider = new FixtureMemoryProvider({
      addressSpace: AddressSpace.Arm9Bus,
      bytes: Uint8Array.from([0xab]),
      name: "arm9-window",
      start: memoryAddress(0x02000000),
    });

    expect(provider.read8(memoryAddress(0x02000000))).toBe(byte(0xab));
  });

  it("rejects out-of-bounds reads and writes", () => {
    const provider = createProvider([0, 1, 2]);

    expect(() => provider.read32(memoryAddress(0))).toThrow(MemoryAccessError);
    expect(() => provider.write16(memoryAddress(2), uint16(0xffff))).toThrow(MemoryAccessError);
  });

  it("rejects writes to read-only memory", () => {
    const provider = createProvider([0], MemoryAccess.ReadOnly);

    expect(() => provider.write8(memoryAddress(0), byte(1))).toThrow(MemoryAccessError);
  });

  it("returns immutable snapshots", () => {
    const provider = createProvider([1, 2, 3]);
    const snapshot = provider.snapshot();

    snapshot[0] = 99;

    expect(provider.read8(memoryAddress(0))).toBe(byte(1));
  });
});
