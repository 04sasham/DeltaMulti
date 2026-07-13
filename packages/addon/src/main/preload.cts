const { contextBridge, ipcRenderer } = require("electron") as typeof import("electron");

import type { DebugOverlayApi, DebugOverlaySnapshot } from "./debugStateContract.js";

const DEBUG_STATE_CHANNEL = "debug-state:read";

const api: DebugOverlayApi = {
  readDebugState: () => ipcRenderer.invoke(DEBUG_STATE_CHANNEL) as Promise<DebugOverlaySnapshot>,
};

contextBridge.exposeInMainWorld("soulSilverOnline", api);