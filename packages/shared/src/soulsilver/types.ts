import type { MemoryAddress } from "../memory/index.js";

export const SOULSILVER_GAME_CODE = "IPGE";
export const SOULSILVER_ROM_VERSION = 0x0a;

export const enum FacingDirection {
  Down = "down",
  Up = "up",
  Left = "left",
  Right = "right",
}

export const enum MovementState {
  Idle = "idle",
  Walking = "walking",
  Running = "running",
  Biking = "biking",
  Surfing = "surfing",
  Transitioning = "transitioning",
  Unknown = "unknown",
}

export const enum BattleState {
  NotInBattle = "notInBattle",
  InBattle = "inBattle",
  Transitioning = "transitioning",
  Unknown = "unknown",
}

export const enum MenuState {
  Closed = "closed",
  Open = "open",
  Dialog = "dialog",
  Unknown = "unknown",
}

export const enum SaveStateStatus {
  Idle = "idle",
  Saving = "saving",
  Loading = "loading",
  Unknown = "unknown",
}

export interface ResearchRequired {
  readonly kind: "researchRequired";
  readonly topic: string;
  readonly reason: string;
}

export interface KnownValue<TValue> {
  readonly kind: "known";
  readonly value: TValue;
}

export type StateValue<TValue> = KnownValue<TValue> | ResearchRequired;

export interface PlayerState {
  readonly x: StateValue<number>;
  readonly y: StateValue<number>;
  readonly facing: StateValue<FacingDirection>;
  readonly currentMap: StateValue<number>;
  readonly isRunning: StateValue<boolean>;
  readonly movement: StateValue<MovementState>;
}

export interface GameState {
  readonly battle: StateValue<BattleState>;
  readonly menu: StateValue<MenuState>;
  readonly save: StateValue<SaveStateStatus>;
}

export interface SoulSilverRuntimeState {
  readonly player: PlayerState;
  readonly game: GameState;
}

export const enum MemoryReadWidth {
  Uint8 = 1,
  Uint16 = 2,
  Uint32 = 4,
}

export type SoulSilverStateField = keyof PlayerState | keyof GameState;

export interface ResolvedAddressField {
  readonly kind: "resolved";
  readonly address: MemoryAddress;
  readonly width: MemoryReadWidth;
}

export interface UnresolvedAddressField {
  readonly kind: "unresolved";
  readonly topic: string;
  readonly reason: string;
}

export type AddressField = ResolvedAddressField | UnresolvedAddressField;

export interface SoulSilverAddressMap {
  readonly player: Record<keyof PlayerState, AddressField>;
  readonly game: Record<keyof GameState, AddressField>;
}

export function known<TValue>(value: TValue): KnownValue<TValue> {
  return { kind: "known", value };
}

export function researchRequired(topic: string, reason: string): ResearchRequired {
  return { kind: "researchRequired", reason, topic };
}
