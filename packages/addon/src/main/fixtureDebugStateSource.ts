import {
  AddressSpace,
  FixtureMemoryProvider,
  MemoryReadWidth,
  SoulSilverStateReader,
  byte,
  memoryAddress,
  resolvedAddress,
  type SoulSilverAddressMap,
  type StateValue,
  uint16,
  uint32,
} from "@soulsilver-online/shared";

import type { DebugOverlaySnapshot } from "./debugStateContract.js";

const FRAME_TIME_MS = 1000 / 60;

export class FixtureDebugStateSource {
  private readonly startedAt = Date.now();
  private readonly memory = new FixtureMemoryProvider({
    addressSpace: AddressSpace.RawMainRamOffset,
    bytes: new Uint8Array(16),
    name: "debug-overlay-fixture",
  });
  private readonly reader = new SoulSilverStateReader({
    addressMap: createDebugAddressMap(),
    memory: this.memory,
  });

  public read(): DebugOverlaySnapshot {
    this.writeFixtureMemory();

    const state = this.reader.readState();
    return {
      connection: "fixture",
      source: "fixture",
      fps: 60,
      game: {
        battle: requireKnown(state.game.battle),
        menu: requireKnown(state.game.menu),
        save: requireKnown(state.game.save),
      },
      player: {
        currentMap: requireKnown(state.player.currentMap),
        facing: requireKnown(state.player.facing),
        isRunning: requireKnown(state.player.isRunning),
        movement: requireKnown(state.player.movement),
        x: requireKnown(state.player.x),
        y: requireKnown(state.player.y),
      },
      remotePlayers: [],
      timestamp: Date.now(),
    };
  }

  private writeFixtureMemory(): void {
    const elapsedFrames = Math.floor((Date.now() - this.startedAt) / FRAME_TIME_MS);
    const x = 40 + (elapsedFrames % 24);
    const y = 18 + (Math.floor(elapsedFrames / 20) % 12);
    const facing = Math.floor(elapsedFrames / 45) % 4;
    const map = 1001 + (Math.floor(elapsedFrames / 240) % 3);
    const isRunning = Math.floor(elapsedFrames / 90) % 2;
    const movement = isRunning === 1 ? 2 : 1;
    const battle = 0;
    const menu = Math.floor(elapsedFrames / 300) % 2;
    const save = 0;

    this.memory.write16(memoryAddress(0), uint16(x));
    this.memory.write16(memoryAddress(2), uint16(y));
    this.memory.write8(memoryAddress(4), byte(facing));
    this.memory.write32(memoryAddress(5), uint32(map));
    this.memory.write8(memoryAddress(9), byte(isRunning));
    this.memory.write8(memoryAddress(10), byte(movement));
    this.memory.write8(memoryAddress(11), byte(battle));
    this.memory.write8(memoryAddress(12), byte(menu));
    this.memory.write8(memoryAddress(13), byte(save));
  }
}

function createDebugAddressMap(): SoulSilverAddressMap {
  return {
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
}

function requireKnown<TValue>(stateValue: StateValue<TValue>): TValue {
  if (stateValue.kind === "researchRequired") {
    throw new Error(`Fixture state unexpectedly requires research: ${stateValue.topic}`);
  }

  return stateValue.value;
}


