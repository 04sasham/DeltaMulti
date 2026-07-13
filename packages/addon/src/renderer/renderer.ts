import { BattleState, FacingDirection, MenuState, MovementState, SaveStateStatus } from "@soulsilver-online/shared";

import type { DebugOverlaySnapshot } from "../main/debugStateContract.js";
import type { DebugOverlayApi } from "../main/preload.js";

import "./styles.css";

declare global {
  interface Window {
    readonly soulSilverOnline?: DebugOverlayApi;
  }
}

const debugApi = window.soulSilverOnline ?? createBrowserFixtureApi();
const elements = {
  activityPulse: byId("activityPulse"),
  connectionLabel: byId("connectionLabel"),
  connectionState: byId("connectionState"),
  fpsValue: byId("fpsValue"),
  gameBattle: byId("gameBattle"),
  gameMenu: byId("gameMenu"),
  gameSave: byId("gameSave"),
  playerFacing: byId("playerFacing"),
  playerMap: byId("playerMap"),
  playerMovement: byId("playerMovement"),
  playerRunning: byId("playerRunning"),
  playerX: byId("playerX"),
  playerY: byId("playerY"),
  updatedValue: byId("updatedValue"),
};

let renderedFrames = 0;
let measuredFps = 0;
let lastFpsSample = performance.now();

function byId(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (element === null) {
    throw new Error(`Missing overlay element: ${id}`);
  }

  return element;
}

function formatLabel(value: string): string {
  return value.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`).trim();
}

function render(snapshot: DebugOverlaySnapshot): void {
  elements.connectionLabel.textContent = formatLabel(snapshot.connection);
  elements.connectionState.dataset.state = snapshot.connection;
  elements.fpsValue.textContent = Math.round(measuredFps || snapshot.fps).toString();
  elements.updatedValue.textContent = new Date(snapshot.timestamp).toLocaleTimeString();

  elements.playerX.textContent = snapshot.player.x.toString();
  elements.playerY.textContent = snapshot.player.y.toString();
  elements.playerMap.textContent = snapshot.player.currentMap.toString();
  elements.playerFacing.textContent = formatLabel(snapshot.player.facing);
  elements.playerMovement.textContent = formatLabel(snapshot.player.movement);
  elements.playerRunning.textContent = snapshot.player.isRunning ? "yes" : "no";

  elements.gameBattle.textContent = formatLabel(snapshot.game.battle);
  elements.gameMenu.textContent = formatLabel(snapshot.game.menu);
  elements.gameSave.textContent = formatLabel(snapshot.game.save);

  elements.activityPulse.style.transform = `translateX(${snapshot.player.x % 100}%)`;
}

async function refresh(): Promise<void> {
  try {
    render(await debugApi.readDebugState());
  } catch (error) {
    elements.connectionLabel.textContent = "disconnected";
    elements.connectionState.dataset.state = "disconnected";
    console.error(error);
  }
}

function measureFps(now: number): void {
  renderedFrames += 1;
  const elapsed = now - lastFpsSample;
  if (elapsed >= 1000) {
    measuredFps = (renderedFrames * 1000) / elapsed;
    renderedFrames = 0;
    lastFpsSample = now;
  }

  requestAnimationFrame(measureFps);
}

function createBrowserFixtureApi(): DebugOverlayApi {
  const startedAt = Date.now();
  return {
    async readDebugState() {
      const elapsedFrames = Math.floor((Date.now() - startedAt) / (1000 / 60));
      const isRunning = Math.floor(elapsedFrames / 90) % 2 === 1;

      return {
        connection: "fixture",
        fps: 60,
        game: {
          battle: BattleState.NotInBattle,
          menu: Math.floor(elapsedFrames / 300) % 2 === 1 ? MenuState.Open : MenuState.Closed,
          save: SaveStateStatus.Idle,
        },
        player: {
          currentMap: 1001 + (Math.floor(elapsedFrames / 240) % 3),
          facing: facingFor(elapsedFrames),
          isRunning,
          movement: isRunning ? MovementState.Running : MovementState.Walking,
          x: 40 + (elapsedFrames % 24),
          y: 18 + (Math.floor(elapsedFrames / 20) % 12),
        },
        timestamp: Date.now(),
      } satisfies DebugOverlaySnapshot;
    },
  };
}

function facingFor(elapsedFrames: number): FacingDirection {
  const directions = [
    FacingDirection.Down,
    FacingDirection.Up,
    FacingDirection.Left,
    FacingDirection.Right,
  ];

  return directions[Math.floor(elapsedFrames / 45) % directions.length] ?? FacingDirection.Down;
}

requestAnimationFrame(measureFps);
void refresh();
window.setInterval(() => {
  void refresh();
}, 250);
