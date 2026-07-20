import { app, BrowserWindow, ipcMain } from "electron";
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { DEBUG_STATE_CHANNEL, type DebugOverlaySnapshot } from "./debugStateContract.js";
import { FixtureDebugStateSource } from "./fixtureDebugStateSource.js";
import { SnapshotDebugStateSource } from "./snapshotDebugStateSource.js";
import { MultiplayerDebugStateSource } from "./multiplayerDebugStateSource.js";
import { StaticDebugStateSource } from "./staticDebugStateSource.js";

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const logDirectory = resolve(currentDirectory, "../../../../work/local");
const logPath = join(logDirectory, "overlay.log");
const relayUrl = process.env.SOULSILVER_ONLINE_RELAY_URL ?? "ws://127.0.0.1:3979";
const displayName = process.env.SOULSILVER_ONLINE_DISPLAY_NAME ?? `Player-${process.pid}`;
const snapshotPath = process.env.SOULSILVER_ONLINE_RAM_SNAPSHOT_PATH;
const addressMapPath = process.env.SOULSILVER_ONLINE_ADDRESS_MAP_PATH;
const publishLocalState = process.env.SOULSILVER_ONLINE_PUBLISH_LOCAL_STATE !== "0";
let debugStateSource: { read(): DebugOverlaySnapshot } = createLocalStateSource();

function createLocalStateSource(): { read(): DebugOverlaySnapshot } {
  if (snapshotPath !== undefined && snapshotPath.length > 0) {
    return addressMapPath === undefined || addressMapPath.length === 0
      ? new SnapshotDebugStateSource({ snapshotPath })
      : new SnapshotDebugStateSource({ addressMapPath, snapshotPath });
  }

  if (!publishLocalState) {
    return new StaticDebugStateSource();
  }

  return new FixtureDebugStateSource();
}

function log(message: string): void {
  const line = `[${new Date().toISOString()}] ${message}\n`;
  mkdirSync(logDirectory, { recursive: true });
  appendFileSync(logPath, line, "utf8");
  console.log(message);
}

async function createWindow(): Promise<void> {
  const rendererPath = join(currentDirectory, "../renderer/index.html");
  log(`creating BrowserWindow displayName=${displayName} relayUrl=${relayUrl}`);
  log(`stateSource=${snapshotPath === undefined || snapshotPath.length === 0 ? "fixture" : "ramSnapshot"} publishLocalState=${publishLocalState}`);
  log(`rendererPath=${rendererPath}`);

  debugStateSource = new MultiplayerDebugStateSource(relayUrl, displayName, createLocalStateSource(), { publishLocalState });

  const window = new BrowserWindow({
    alwaysOnTop: true,
    backgroundColor: "#101418",
    center: true,
    height: 680,
    minHeight: 560,
    minWidth: 540,
    show: false,
    skipTaskbar: false,
    title: "SoulSilver Online Debug Overlay",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: join(currentDirectory, "preload.cjs"),
    },
    width: 760,
  });

  window.on("ready-to-show", () => log("window ready-to-show"));
  window.on("show", () => log("window show event"));
  window.on("closed", () => log("window closed"));
  window.webContents.on("did-finish-load", () => log("renderer did-finish-load"));
  window.webContents.on("did-fail-load", (_event, errorCode, errorDescription, validatedUrl) => {
    log(`renderer failed ${validatedUrl}: ${errorCode} ${errorDescription}`);
  });
  window.webContents.on("render-process-gone", (_event, details) => {
    log(`renderer process gone: ${details.reason} exitCode=${details.exitCode}`);
  });
  window.webContents.on("console-message", (_event, _level, message) => {
    log(`[renderer] ${message}`);
  });

  window.setMenuBarVisibility(false);
  window.show();
  window.focus();
  log(`window show requested visible=${window.isVisible()} minimized=${window.isMinimized()}`);

  await window.loadFile(rendererPath);
  window.show();
  window.focus();
  log(`window loaded visible=${window.isVisible()} bounds=${JSON.stringify(window.getBounds())}`);
}

process.on("uncaughtException", (error) => {
  log(`uncaughtException: ${error.stack ?? error.message}`);
});

process.on("unhandledRejection", (reason) => {
  log(`unhandledRejection: ${String(reason)}`);
});

ipcMain.handle(DEBUG_STATE_CHANNEL, () => debugStateSource.read());

log(`main loaded app.isReady=${app.isReady()}`);

app.once("ready", () => {
  log("app ready event");
  void createWindow();
});

if (app.isReady()) {
  log("app was already ready");
  void createWindow();
}

app.on("activate", () => {
  log("app activate");
  if (BrowserWindow.getAllWindows().length === 0) {
    void createWindow();
  }
});

app.on("window-all-closed", () => {
  log("window-all-closed");
  if (process.platform !== "darwin") {
    app.quit();
  }
});


