import { describe, expect, it } from "vitest";

import { createPlayerPosition, parseNetworkPacket, serializeNetworkPacket } from "./packets.js";
import { NetworkPacketType } from "./types.js";

describe("network packet serialization", () => {
  it("round trips a player position packet", () => {
    const packet = createPlayerPosition("peer-a", {
      facing: "down",
      isRunning: false,
      mapId: 1001,
      movement: "walking",
      x: 12,
      y: 34,
    });

    expect(parseNetworkPacket(serializeNetworkPacket(packet))).toEqual(packet);
  });

  it("rejects malformed packets", () => {
    expect(parseNetworkPacket("{")).toBeNull();
    expect(parseNetworkPacket(JSON.stringify({ sentAt: 1, type: NetworkPacketType.Heartbeat, version: 999 }))).toBeNull();
  });
});
