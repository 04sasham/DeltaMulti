import { contextBridge, ipcRenderer } from "electron";

import { DEBUG_STATE_CHANNEL, type DebugOverlaySnapshot } from "./debugStateContract.js";

export interface DebugOverlayApi {
  readDebugState(): Promise<DebugOverlaySnapshot>;
}

const api: DebugOverlayApi = {
  readDebugState: () => ipcRenderer.invoke(DEBUG_STATE_CHANNEL) as Promise<DebugOverlaySnapshot>,
};

contextBridge.exposeInMainWorld("soulSilverOnline", api);
