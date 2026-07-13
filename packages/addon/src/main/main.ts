import { app, BrowserWindow, ipcMain } from "electron";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { DEBUG_STATE_CHANNEL } from "./debugStateContract.js";
import { MultiplayerDebugStateSource } from "./multiplayerDebugStateSource.js";

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const relayUrl = process.env.SOULSILVER_ONLINE_RELAY_URL ?? "ws://127.0.0.1:3979";
const displayName = process.env.SOULSILVER_ONLINE_DISPLAY_NAME ?? `Player-${process.pid}`;
const debugStateSource = new MultiplayerDebugStateSource(relayUrl, displayName);

async function createWindow(): Promise<void> {
  const window = new BrowserWindow({
    alwaysOnTop: true,
    backgroundColor: "#101418",
    height: 680,
    minHeight: 560,
    minWidth: 540,
    show: false,
    title: "SoulSilver Online Debug Overlay",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: join(currentDirectory, "preload.js"),
    },
    width: 760,
  });

  window.once("ready-to-show", () => {
    window.show();
  });

  await window.loadFile(join(currentDirectory, "../renderer/index.html"));
}

ipcMain.handle(DEBUG_STATE_CHANNEL, () => debugStateSource.read());

await app.whenReady();
await createWindow();

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    void createWindow();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
