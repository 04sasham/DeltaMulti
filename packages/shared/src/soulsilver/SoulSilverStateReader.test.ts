import { describe, expect, it } from "vitest";

import { AddressSpace, FixtureMemoryProvider, memoryAddress } from "../memory/index.js";
import { resolvedAddress, unresolvedSoulSilverAddressMap } from "./addressMap.js";
import { SoulSilverStateReader } from "./SoulSilverStateReader.js";
import {
  BattleState,
  FacingDirection,
  MemoryReadWidth,
  MenuState,
  MovementState,
  SaveStateStatus,
  type SoulSilverAddressMap,
} from "./types.js";

function knownValue<TValue>(stateValue: { readonly kind: string; readonly value?: TValue }): TValue {
  if (stateValue.kind !== "known") {
    throw new Error(`Expected known value, received ${stateValue.kind}`);
  }

  return stateValue.value as TValue;
}

describe("SoulSilverStateReader", () => {
  it("reports unresolved research fields without guessing values", () => {
    const memory = new FixtureMemoryProvider({
      addressSpace: AddressSpace.RawMainRamOffset,
      bytes: Uint8Array.from([0]),
      name: "empty-fixture",
    });
    const reader = new SoulSilverStateReader({
      addressMap: unresolvedSoulSilverAddressMap,
      memory,
    });

    const state = reader.readState();

    expect(state.player.x).toMatchObject({
      kind: "researchRequired",
      topic: "player x coordinate",
    });
    expect(state.game.battle).toMatchObject({
      kind: "researchRequired",
      topic: "game battle state",
    });
  });

  it("decodes a fully resolved fixture-backed state", () => {
    const memory = new FixtureMemoryProvider({
      addressSpace: AddressSpace.RawMainRamOffset,
      bytes: Uint8Array.from([
        0x34,
        0x12,
        0x78,
        0x56,
        0x03,
        0xef,
        0xbe,
        0xad,
        0xde,
        0x01,
        0x02,
        0x01,
        0x02,
        0x00,
      ]),
      name: "resolved-fixture",
    });

    const addressMap: SoulSilverAddressMap = {
      game: {
        battle: resolvedAddress(memoryAddress(11), MemoryReadWidth.Uint8),
        menu: resolvedAddress(memoryAddress(12), MemoryReadWidth.Uint8),
        save: resolvedAddress(memoryAddress(13), MemoryReadWidth.Uint8),
      },
      player: {
        currentMap: resolvedAddress(memoryAddress(5), MemoryReadWidth.Uint32),
        facing: resolvedAddress(memoryAddress(4), MemoryReadWidth.Uint8),
        isRunning: resolvedAddress(memoryAddress(9), MemoryReadWidth.Uint8),
        movement: resolvedAddress(memoryAddress(10), MemoryReadWidth.Uint8),
        x: resolvedAddress(memoryAddress(0), MemoryReadWidth.Uint16),
        y: resolvedAddress(memoryAddress(2), MemoryReadWidth.Uint16),
      },
    };

    const reader = new SoulSilverStateReader({ addressMap, memory });
    const state = reader.readState();

    expect(knownValue(state.player.x)).toBe(0x1234);
    expect(knownValue(state.player.y)).toBe(0x5678);
    expect(knownValue(state.player.facing)).toBe(FacingDirection.Right);
    expect(knownValue(state.player.currentMap)).toBe(0xdeadbeef);
    expect(knownValue(state.player.isRunning)).toBe(true);
    expect(knownValue(state.player.movement)).toBe(MovementState.Running);
    expect(knownValue(state.game.battle)).toBe(BattleState.InBattle);
    expect(knownValue(state.game.menu)).toBe(MenuState.Dialog);
    expect(knownValue(state.game.save)).toBe(SaveStateStatus.Idle);
  });


  it("decodes verified SoulSilver facing values", () => {
    const expectedDirections = [
      FacingDirection.Up,
      FacingDirection.Down,
      FacingDirection.Left,
      FacingDirection.Right,
    ];

    for (const [rawValue, expectedDirection] of expectedDirections.entries()) {
      const memory = new FixtureMemoryProvider({
        addressSpace: AddressSpace.RawMainRamOffset,
        bytes: Uint8Array.from([rawValue]),
        name: `facing-${rawValue}`,
      });
      const addressMap: SoulSilverAddressMap = {
        ...unresolvedSoulSilverAddressMap,
        player: {
          ...unresolvedSoulSilverAddressMap.player,
          facing: resolvedAddress(memoryAddress(0), MemoryReadWidth.Uint8),
        },
      };

      const state = new SoulSilverStateReader({ addressMap, memory }).readState();

      expect(knownValue(state.player.facing)).toBe(expectedDirection);
    }
  });
  it("supports partially resolved maps", () => {
    const memory = new FixtureMemoryProvider({
      addressSpace: AddressSpace.RawMainRamOffset,
      bytes: Uint8Array.from([9]),
      name: "partial-fixture",
    });
    const addressMap: SoulSilverAddressMap = {
      ...unresolvedSoulSilverAddressMap,
      player: {
        ...unresolvedSoulSilverAddressMap.player,
        x: resolvedAddress(memoryAddress(0), MemoryReadWidth.Uint8),
      },
    };

    const state = new SoulSilverStateReader({ addressMap, memory }).readState();

    expect(knownValue(state.player.x)).toBe(9);
    expect(state.player.y.kind).toBe("researchRequired");
  });
});
