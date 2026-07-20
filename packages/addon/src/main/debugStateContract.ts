import type { BattleState, FacingDirection, MenuState, MovementState, SaveStateStatus } from "@soulsilver-online/shared";

export const DEBUG_STATE_CHANNEL = "debug-state:read";

export type ConnectionState = "fixture" | "connecting" | "disconnected" | "connected";
export type DebugStateSourceKind = "fixture" | "ramSnapshot" | "spectator";

export interface DebugRemotePlayer {
  readonly peerId: string;
  readonly displayName: string;
  readonly x: number;
  readonly y: number;
  readonly currentMap: number;
  readonly facing: string;
  readonly movement: string;
  readonly isRunning: boolean;
  readonly updatedAt: number;
}

export interface DebugOverlayApi {
  readDebugState(): Promise<DebugOverlaySnapshot>;
}

export interface DebugOverlaySnapshot {
  readonly timestamp: number;
  readonly fps: number;
  readonly connection: ConnectionState;
  readonly source: DebugStateSourceKind;
  readonly player: {
    readonly x: number;
    readonly y: number;
    readonly currentMap: number;
    readonly facing: FacingDirection;
    readonly movement: MovementState;
    readonly isRunning: boolean;
  };
  readonly game: {
    readonly battle: BattleState;
    readonly menu: MenuState;
    readonly save: SaveStateStatus;
  };
  readonly remotePlayers: readonly DebugRemotePlayer[];
}
