import { BattleState, FacingDirection, MenuState, MovementState, SaveStateStatus } from "@soulsilver-online/shared";

import type { DebugOverlaySnapshot } from "./debugStateContract.js";

export class StaticDebugStateSource {
  public read(): DebugOverlaySnapshot {
    return {
      connection: "fixture",
      source: "spectator",
      fps: 60,
      game: {
        battle: BattleState.Unknown,
        menu: MenuState.Unknown,
        save: SaveStateStatus.Idle,
      },
      player: {
        currentMap: 0,
        facing: FacingDirection.Down,
        isRunning: false,
        movement: MovementState.Unknown,
        x: 0,
        y: 0,
      },
      remotePlayers: [],
      timestamp: Date.now(),
    };
  }
}