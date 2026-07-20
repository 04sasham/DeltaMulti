import { type MemoryProvider } from "../memory/index.js";
import {
  type AddressField,
  BattleState,
  FacingDirection,
  type GameState,
  type PlayerState,
  type ResolvedAddressField,
  MenuState,
  MemoryReadWidth,
  MovementState,
  SaveStateStatus,
  type SoulSilverAddressMap,
  type SoulSilverRuntimeState,
  type StateValue,
  known,
  researchRequired,
} from "./types.js";

export interface StateReader<TState> {
  readState(): TState;
}

export interface SoulSilverStateReaderOptions {
  readonly memory: MemoryProvider;
  readonly addressMap: SoulSilverAddressMap;
}

export class SoulSilverStateReader implements StateReader<SoulSilverRuntimeState> {
  private readonly memory: MemoryProvider;
  private readonly addressMap: SoulSilverAddressMap;

  public constructor(options: SoulSilverStateReaderOptions) {
    this.memory = options.memory;
    this.addressMap = options.addressMap;
  }

  public readState(): SoulSilverRuntimeState {
    return {
      game: this.readGameState(),
      player: this.readPlayerState(),
    };
  }

  private readPlayerState(): PlayerState {
    return {
      currentMap: this.readNumber(this.addressMap.player.currentMap),
      facing: this.readFacing(this.addressMap.player.facing),
      isRunning: this.readBoolean(this.addressMap.player.isRunning),
      movement: this.readMovement(this.addressMap.player.movement),
      x: this.readNumber(this.addressMap.player.x),
      y: this.readNumber(this.addressMap.player.y),
    };
  }

  private readGameState(): GameState {
    return {
      battle: this.readBattle(this.addressMap.game.battle),
      menu: this.readMenu(this.addressMap.game.menu),
      save: this.readSave(this.addressMap.game.save),
    };
  }

  private readNumber(field: AddressField): StateValue<number> {
    if (field.kind === "unresolved") {
      return researchRequired(field.topic, field.reason);
    }

    return known(this.readUnsigned(field));
  }

  private readBoolean(field: AddressField): StateValue<boolean> {
    if (field.kind === "unresolved") {
      return researchRequired(field.topic, field.reason);
    }

    return known(this.readUnsigned(field) !== 0);
  }

  private readFacing(field: AddressField): StateValue<FacingDirection> {
    if (field.kind === "unresolved") {
      return researchRequired(field.topic, field.reason);
    }

    const value = this.readUnsigned(field);
    switch (value) {
      case 0:
        return known(FacingDirection.Up);
      case 1:
        return known(FacingDirection.Down);
      case 2:
        return known(FacingDirection.Left);
      case 3:
        return known(FacingDirection.Right);
      default:
        return researchRequired("player facing direction decode", `Unrecognized SoulSilver facing value ${value}.`);
    }
  }

  private readMovement(field: AddressField): StateValue<MovementState> {
    if (field.kind === "unresolved") {
      return researchRequired(field.topic, field.reason);
    }

    const value = this.readUnsigned(field);
    switch (value) {
      case 0:
        return known(MovementState.Idle);
      case 1:
        return known(MovementState.Walking);
      case 2:
        return known(MovementState.Running);
      case 3:
        return known(MovementState.Biking);
      case 4:
        return known(MovementState.Surfing);
      case 5:
        return known(MovementState.Transitioning);
      default:
        return known(MovementState.Unknown);
    }
  }

  private readBattle(field: AddressField): StateValue<BattleState> {
    if (field.kind === "unresolved") {
      return researchRequired(field.topic, field.reason);
    }

    const value = this.readUnsigned(field);
    switch (value) {
      case 0:
        return known(BattleState.NotInBattle);
      case 1:
        return known(BattleState.InBattle);
      case 2:
        return known(BattleState.Transitioning);
      default:
        return known(BattleState.Unknown);
    }
  }

  private readMenu(field: AddressField): StateValue<MenuState> {
    if (field.kind === "unresolved") {
      return researchRequired(field.topic, field.reason);
    }

    const value = this.readUnsigned(field);
    switch (value) {
      case 0:
        return known(MenuState.Closed);
      case 1:
        return known(MenuState.Open);
      case 2:
        return known(MenuState.Dialog);
      default:
        return known(MenuState.Unknown);
    }
  }

  private readSave(field: AddressField): StateValue<SaveStateStatus> {
    if (field.kind === "unresolved") {
      return researchRequired(field.topic, field.reason);
    }

    const value = this.readUnsigned(field);
    switch (value) {
      case 0:
        return known(SaveStateStatus.Idle);
      case 1:
        return known(SaveStateStatus.Saving);
      case 2:
        return known(SaveStateStatus.Loading);
      default:
        return known(SaveStateStatus.Unknown);
    }
  }

  private readUnsigned(field: ResolvedAddressField): number {
    switch (field.width) {
      case MemoryReadWidth.Uint8:
        return this.memory.read8(field.address);
      case MemoryReadWidth.Uint16:
        return this.memory.read16(field.address);
      case MemoryReadWidth.Uint32:
        return this.memory.read32(field.address);
    }
  }
}
