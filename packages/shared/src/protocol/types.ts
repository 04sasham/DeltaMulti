export const PROTOCOL_VERSION = 1;

export enum NetworkPacketType {
  ClientHello = "ClientHello",
  ServerWelcome = "ServerWelcome",
  PlayerJoined = "PlayerJoined",
  PlayerLeft = "PlayerLeft",
  PlayerPosition = "PlayerPosition",
  Heartbeat = "Heartbeat",
}

export interface PlayerPose {
  readonly mapId: number;
  readonly x: number;
  readonly y: number;
  readonly facing: string;
  readonly movement: string;
  readonly isRunning: boolean;
}

interface PacketBase {
  readonly type: NetworkPacketType;
  readonly version: typeof PROTOCOL_VERSION;
  readonly sentAt: number;
}

export interface ClientHelloPacket extends PacketBase {
  readonly type: NetworkPacketType.ClientHello;
  readonly displayName: string;
}

export interface ServerWelcomePacket extends PacketBase {
  readonly type: NetworkPacketType.ServerWelcome;
  readonly peerId: string;
}

export interface PlayerJoinedPacket extends PacketBase {
  readonly type: NetworkPacketType.PlayerJoined;
  readonly peerId: string;
  readonly displayName: string;
}

export interface PlayerLeftPacket extends PacketBase {
  readonly type: NetworkPacketType.PlayerLeft;
  readonly peerId: string;
}

export interface PlayerPositionPacket extends PacketBase {
  readonly type: NetworkPacketType.PlayerPosition;
  readonly peerId: string;
  readonly pose: PlayerPose;
}

export interface HeartbeatPacket extends PacketBase {
  readonly type: NetworkPacketType.Heartbeat;
}

export type ClientPacket = ClientHelloPacket | PlayerPositionPacket | HeartbeatPacket;

export type ServerPacket =
  | ServerWelcomePacket
  | PlayerJoinedPacket
  | PlayerLeftPacket
  | PlayerPositionPacket
  | HeartbeatPacket;

export type NetworkPacket = ClientPacket | ServerPacket;
