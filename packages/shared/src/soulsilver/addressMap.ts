import { type MemoryAddress } from "../memory/index.js";
import { type AddressField, MemoryReadWidth, type SoulSilverAddressMap } from "./types.js";

function unresolved(topic: string): AddressField {
  return {
    kind: "unresolved",
    reason: "SoulSilver runtime address has not been verified for IPGE ROM version 0x0A.",
    topic,
  };
}

export const unresolvedSoulSilverAddressMap: SoulSilverAddressMap = {
  game: {
    battle: unresolved("game battle state"),
    menu: unresolved("game menu state"),
    save: unresolved("game save state"),
  },
  player: {
    currentMap: unresolved("player current map"),
    facing: unresolved("player facing direction"),
    isRunning: unresolved("player running state"),
    movement: unresolved("player movement state"),
    x: unresolved("player x coordinate"),
    y: unresolved("player y coordinate"),
  },
};

export function resolvedAddress(address: MemoryAddress, width: MemoryReadWidth): AddressField {
  return { address, kind: "resolved", width };
}
