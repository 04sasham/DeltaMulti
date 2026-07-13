import type { BattleState, FacingDirection, MenuState, MovementState, SaveStateStatus } from "@soulsilver-online/shared";

export const DEBUG_STATE_CHANNEL = "debug-state:read";

export type ConnectionState = "fixture" | "disconnected" | "connected";

export interface DebugOverlaySnapshot {
  readonly timestamp: number;
  readonly fps: number;
  readonly connection: ConnectionState;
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
}
