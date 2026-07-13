import { app, BrowserWindow, ipcMain } from "electron";
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { DEBUG_STATE_CHANNEL } from "./debugStateContract.js";
import { MultiplayerDebugStateSource } from "./multiplayerDebugStateSource.js";

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const logDirectory = resolve(currentDirectory, "../../../../work/local");
const logPath = join(logDirectory, "overlay.log");
const relayUrl = process.env.SOULSILVER_ONLINE_RELAY_URL ?? "ws://127.0.0.1:3979";
const displayName = process.env.SOULSILVER_ONLINE_DISPLAY_NAME ?? `Player-${process.pid}`;
const debugStateSource = new MultiplayerDebugStateSource(relayUrl, displayName);

function log(message: string): void {
  const line = `[${new Date().toISOString()}] ${message}\n`;
  mkdirSync(logDirectory, { recursive: true });
  appendFileSync(logPath, line, "utf8");
  console.log(message);
}

async function createWindow(): Promise<void> {
  const rendererPath = join(currentDirectory, "../renderer/index.html");
  log(`creating BrowserWindow displayName=${displayName} relayUrl=${relayUrl}`);
  log(`rendererPath=${rendererPath}`);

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
      preload: join(currentDirectory, "preload.js"),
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

log("waiting for app ready");
await app.whenReady();
log("app ready");
await createWindow();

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

