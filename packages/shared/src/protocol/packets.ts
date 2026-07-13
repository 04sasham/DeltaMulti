import { NetworkPacketType, PROTOCOL_VERSION, type NetworkPacket, type PlayerPose } from "./types.js";

export function createClientHello(displayName: string, sentAt = Date.now()): NetworkPacket {
  return {
    displayName,
    sentAt,
    type: NetworkPacketType.ClientHello,
    version: PROTOCOL_VERSION,
  };
}

export function createServerWelcome(peerId: string, sentAt = Date.now()): NetworkPacket {
  return {
    peerId,
    sentAt,
    type: NetworkPacketType.ServerWelcome,
    version: PROTOCOL_VERSION,
  };
}

export function createPlayerJoined(peerId: string, displayName: string, sentAt = Date.now()): NetworkPacket {
  return {
    displayName,
    peerId,
    sentAt,
    type: NetworkPacketType.PlayerJoined,
    version: PROTOCOL_VERSION,
  };
}

export function createPlayerLeft(peerId: string, sentAt = Date.now()): NetworkPacket {
  return {
    peerId,
    sentAt,
    type: NetworkPacketType.PlayerLeft,
    version: PROTOCOL_VERSION,
  };
}

export function createPlayerPosition(peerId: string, pose: PlayerPose, sentAt = Date.now()): NetworkPacket {
  return {
    peerId,
    pose,
    sentAt,
    type: NetworkPacketType.PlayerPosition,
    version: PROTOCOL_VERSION,
  };
}

export function createHeartbeat(sentAt = Date.now()): NetworkPacket {
  return {
    sentAt,
    type: NetworkPacketType.Heartbeat,
    version: PROTOCOL_VERSION,
  };
}

export function createPeerId(): string {
  const randomUUID = globalThis.crypto?.randomUUID;
  if (randomUUID !== undefined) {
    return randomUUID.call(globalThis.crypto);
  }

  return `peer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function parseNetworkPacket(data: string): NetworkPacket | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    return null;
  }

  return isNetworkPacket(parsed) ? parsed : null;
}

export function serializeNetworkPacket(packet: NetworkPacket): string {
  return JSON.stringify(packet);
}

function isNetworkPacket(value: unknown): value is NetworkPacket {
  if (!isRecord(value) || value.version !== PROTOCOL_VERSION || typeof value.sentAt !== "number") {
    return false;
  }

  switch (value.type) {
    case NetworkPacketType.ClientHello:
      return typeof value.displayName === "string";
    case NetworkPacketType.ServerWelcome:
    case NetworkPacketType.PlayerLeft:
      return typeof value.peerId === "string";
    case NetworkPacketType.PlayerJoined:
      return typeof value.peerId === "string" && typeof value.displayName === "string";
    case NetworkPacketType.PlayerPosition:
      return typeof value.peerId === "string" && isPlayerPose(value.pose);
    case NetworkPacketType.Heartbeat:
      return true;
    default:
      return false;
  }
}

function isPlayerPose(value: unknown): value is PlayerPose {
  return (
    isRecord(value) &&
    typeof value.mapId === "number" &&
    typeof value.x === "number" &&
    typeof value.y === "number" &&
    typeof value.facing === "string" &&
    typeof value.movement === "string" &&
    typeof value.isRunning === "boolean"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

