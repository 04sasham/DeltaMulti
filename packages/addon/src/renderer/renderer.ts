import { BattleState, FacingDirection, MenuState, MovementState, SaveStateStatus } from "@soulsilver-online/shared";

import type { DebugOverlayApi, DebugOverlaySnapshot, DebugRemotePlayer } from "../main/debugStateContract.js";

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
  localMarker: byId("localMarker"),
  playerFacing: byId("playerFacing"),
  playerMap: byId("playerMap"),
  playerMovement: byId("playerMovement"),
  playerRunning: byId("playerRunning"),
  playerX: byId("playerX"),
  playerY: byId("playerY"),
  remoteCount: byId("remoteCount"),
  sourceValue: byId("sourceValue"),
  updatedValue: byId("updatedValue"),
  worldMap: byId("worldMap"),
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
  elements.sourceValue.textContent =
    snapshot.source === "ramSnapshot" ? "RAM snapshot" : snapshot.source === "spectator" ? "Spectator" : "Fixture";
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
  renderWorld(snapshot);
}

function renderWorld(snapshot: DebugOverlaySnapshot): void {
  elements.remoteCount.textContent = snapshot.remotePlayers.length.toString();
  setMarkerPosition(elements.localMarker, snapshot.player.x, snapshot.player.y);
  elements.localMarker.dataset.facing = snapshot.player.facing;

  for (const marker of Array.from(elements.worldMap.querySelectorAll(".remote"))) {
    marker.remove();
  }

  for (const remote of snapshot.remotePlayers) {
    if (remote.currentMap !== 0 && snapshot.player.currentMap !== 0 && remote.currentMap !== snapshot.player.currentMap) {
      continue;
    }

    const marker = document.createElement("span");
    marker.className = "player-marker remote";
    marker.title = remote.displayName;
    marker.dataset.facing = remote.facing;
    marker.textContent = initials(remote);
    setMarkerPosition(marker, remote.x, remote.y);
    elements.worldMap.append(marker);
  }
}

function setMarkerPosition(marker: HTMLElement, x: number, y: number): void {
  const normalizedX = clamp(((x % 64) / 63) * 100, 2, 98);
  const normalizedY = clamp(((y % 48) / 47) * 100, 4, 96);
  marker.style.left = `${normalizedX}%`;
  marker.style.top = `${normalizedY}%`;
}

function initials(remote: DebugRemotePlayer): string {
  return remote.displayName.trim().slice(0, 2).toUpperCase() || "P";
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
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
        source: "fixture",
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
        remotePlayers: [
          {
            currentMap: 1001 + (Math.floor(elapsedFrames / 240) % 3),
            displayName: "Fixture B",
            facing: FacingDirection.Left,
            isRunning: false,
            movement: MovementState.Walking,
            peerId: "fixture-b",
            updatedAt: Date.now(),
            x: 18 + (elapsedFrames % 20),
            y: 30,
          },
        ],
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

