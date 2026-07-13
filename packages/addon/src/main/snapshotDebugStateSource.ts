import { readFileSync } from "node:fs";

import {
  AddressSpace,
  BattleState,
  FacingDirection,
  FixtureMemoryProvider,
  MemoryAccess,
  MemoryReadWidth,
  MenuState,
  MovementState,
  SaveStateStatus,
  SoulSilverStateReader,
  memoryAddress,
  resolvedAddress,
  type AddressField,
  type SoulSilverAddressMap,
  type StateValue,
} from "@soulsilver-online/shared";

import type { DebugOverlaySnapshot } from "./debugStateContract.js";

interface SnapshotDebugStateSourceOptions {
  readonly snapshotPath: string;
  readonly addressMapPath?: string;
}

export class SnapshotDebugStateSource {
  private readonly snapshotPath: string;
  private readonly addressMap: SoulSilverAddressMap;

  public constructor(options: SnapshotDebugStateSourceOptions) {
    this.snapshotPath = options.snapshotPath;
    this.addressMap = options.addressMapPath === undefined ? createFixtureCompatibleAddressMap() : readAddressMap(options.addressMapPath);
  }

  public read(): DebugOverlaySnapshot {
    const bytes = readFileSync(this.snapshotPath);
    const memory = new FixtureMemoryProvider({
      access: MemoryAccess.ReadOnly,
      addressSpace: AddressSpace.RawMainRamOffset,
      bytes: new Uint8Array(bytes),
      name: "snapshot-file",
    });
    const state = new SoulSilverStateReader({ addressMap: this.addressMap, memory }).readState();

    return {
      connection: "fixture",
      source: "ramSnapshot",
      fps: 60,
      game: {
        battle: knownOrDefault(state.game.battle, BattleState.Unknown),
        menu: knownOrDefault(state.game.menu, MenuState.Unknown),
        save: knownOrDefault(state.game.save, SaveStateStatus.Idle),
      },
      player: {
        currentMap: knownOrDefault(state.player.currentMap, 0),
        facing: knownOrDefault(state.player.facing, FacingDirection.Down),
        isRunning: knownOrDefault(state.player.isRunning, false),
        movement: knownOrDefault(state.player.movement, MovementState.Unknown),
        x: knownOrDefault(state.player.x, 0),
        y: knownOrDefault(state.player.y, 0),
      },
      remotePlayers: [],
      timestamp: Date.now(),
    };
  }
}

function readAddressMap(path: string): SoulSilverAddressMap {
  const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (!isRecord(parsed)) {
    throw new Error(`Address map must be a JSON object: ${path}`);
  }

  return {
    game: {
      battle: parseAddressField(parsed, "game", "battle"),
      menu: parseAddressField(parsed, "game", "menu"),
      save: parseAddressField(parsed, "game", "save"),
    },
    player: {
      currentMap: parseAddressField(parsed, "player", "currentMap"),
      facing: parseAddressField(parsed, "player", "facing"),
      isRunning: parseAddressField(parsed, "player", "isRunning"),
      movement: parseAddressField(parsed, "player", "movement"),
      x: parseAddressField(parsed, "player", "x"),
      y: parseAddressField(parsed, "player", "y"),
    },
  };
}

function parseAddressField(root: Record<string, unknown>, group: "game" | "player", field: string): AddressField {
  const groupValue = root[group];
  if (!isRecord(groupValue)) {
    return unresolvedAddressField(group, field);
  }

  const value = groupValue[field];
  if (!isRecord(value)) {
    return unresolvedAddressField(group, field);
  }

  if (value.kind === "unresolved") {
    return {
      kind: "unresolved",
      reason: readString(value, "reason", `${group}.${field}`),
      topic: readString(value, "topic", `${group}.${field}`),
    };
  }

  if (value.kind === "resolved") {
    return resolvedAddress(memoryAddress(readNumber(value, "address", `${group}.${field}`)), readWidth(value, `${group}.${field}`));
  }

  throw new Error(`Address map field must be resolved or unresolved: ${group}.${field}`);
}

function unresolvedAddressField(group: "game" | "player", field: string): AddressField {
  return {
    kind: "unresolved",
    reason: "Address map omitted this field because it is not verified yet.",
    topic: `${group} ${field}`,
  };
}

function readWidth(value: Record<string, unknown>, label: string): MemoryReadWidth {
  const width = readNumber(value, "width", label);
  switch (width) {
    case MemoryReadWidth.Uint8:
      return MemoryReadWidth.Uint8;
    case MemoryReadWidth.Uint16:
      return MemoryReadWidth.Uint16;
    case MemoryReadWidth.Uint32:
      return MemoryReadWidth.Uint32;
    default:
      throw new Error(`Address map field has unsupported width: ${label}.${width}`);
  }
}

function readNumber(value: Record<string, unknown>, key: string, label: string): number {
  const field = value[key];
  if (typeof field !== "number") {
    throw new Error(`Address map field must be numeric: ${label}.${key}`);
  }

  return field;
}

function readString(value: Record<string, unknown>, key: string, label: string): string {
  const field = value[key];
  if (typeof field !== "string") {
    throw new Error(`Address map field must be a string: ${label}.${key}`);
  }

  return field;
}

function createFixtureCompatibleAddressMap(): SoulSilverAddressMap {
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

function knownOrDefault<TValue>(stateValue: StateValue<TValue>, fallback: TValue): TValue {
  if (stateValue.kind === "researchRequired") {
    return fallback;
  }

  return stateValue.value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
