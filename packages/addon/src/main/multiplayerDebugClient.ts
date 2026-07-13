import {
  NetworkPacketType,
  createClientHello,
  createHeartbeat,
  createPlayerPosition,
  parseNetworkPacket,
  serializeNetworkPacket,
  type PlayerPose,
} from "@soulsilver-online/shared";
import WebSocket, { type RawData } from "ws";

import type { ConnectionState, DebugOverlaySnapshot, DebugRemotePlayer } from "./debugStateContract.js";

const RECONNECT_DELAY_MS = 1_500;
const HEARTBEAT_INTERVAL_MS = 5_000;

interface RemotePeer {
  displayName: string;
  pose?: PlayerPose;
  updatedAt: number;
}

export class MultiplayerDebugClient {
  private connectionState: ConnectionState = "connecting";
  private heartbeatTimer: NodeJS.Timeout | undefined;
  private reconnectTimer: NodeJS.Timeout | undefined;
  private socket: WebSocket | undefined;
  private peerId: string | undefined;
  private readonly remotes = new Map<string, RemotePeer>();

  public constructor(
    private readonly url: string,
    private readonly displayName: string,
  ) {}

  public start(): void {
    if (this.socket !== undefined || this.reconnectTimer !== undefined) {
      return;
    }

    this.connect();
  }

  public get state(): ConnectionState {
    return this.connectionState;
  }

  public publish(snapshot: DebugOverlaySnapshot): void {
    if (this.peerId === undefined || this.socket?.readyState !== WebSocket.OPEN) {
      return;
    }

    this.socket.send(
      serializeNetworkPacket(
        createPlayerPosition(this.peerId, {
          facing: snapshot.player.facing,
          isRunning: snapshot.player.isRunning,
          mapId: snapshot.player.currentMap,
          movement: snapshot.player.movement,
          x: snapshot.player.x,
          y: snapshot.player.y,
        }),
      ),
    );
  }

  public readRemotePlayers(): readonly DebugRemotePlayer[] {
    return [...this.remotes.entries()].flatMap(([peerId, remote]) => {
      if (remote.pose === undefined) {
        return [];
      }

      return [
        {
          currentMap: remote.pose.mapId,
          displayName: remote.displayName,
          facing: remote.pose.facing,
          isRunning: remote.pose.isRunning,
          movement: remote.pose.movement,
          peerId,
          updatedAt: remote.updatedAt,
          x: remote.pose.x,
          y: remote.pose.y,
        },
      ];
    });
  }

  private connect(): void {
    this.connectionState = "connecting";
    const socket = new WebSocket(this.url);
    this.socket = socket;

    socket.on("open", () => {
      this.connectionState = "connected";
      socket.send(serializeNetworkPacket(createClientHello(this.displayName)));
      this.heartbeatTimer = setInterval(() => {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(serializeNetworkPacket(createHeartbeat()));
        }
      }, HEARTBEAT_INTERVAL_MS);
    });

    socket.on("message", (data) => this.handleMessage(data));
    socket.on("close", () => this.scheduleReconnect(socket));
    socket.on("error", () => this.scheduleReconnect(socket));
  }

  private handleMessage(data: RawData): void {
    const packet = parseNetworkPacket(data.toString("utf8"));
    if (packet === null) {
      return;
    }

    switch (packet.type) {
      case NetworkPacketType.ServerWelcome:
        this.peerId = packet.peerId;
        return;
      case NetworkPacketType.PlayerJoined:
        this.remotes.set(packet.peerId, {
          displayName: packet.displayName,
          updatedAt: packet.sentAt,
        });
        return;
      case NetworkPacketType.PlayerLeft:
        this.remotes.delete(packet.peerId);
        return;
      case NetworkPacketType.PlayerPosition:
        this.remotes.set(packet.peerId, {
          displayName: this.remotes.get(packet.peerId)?.displayName ?? "Player",
          pose: packet.pose,
          updatedAt: packet.sentAt,
        });
        return;
      case NetworkPacketType.Heartbeat:
        return;
      default:
        return;
    }
  }

  private scheduleReconnect(socket: WebSocket): void {
    if (this.socket !== socket) {
      return;
    }

    this.socket = undefined;
    this.peerId = undefined;
    this.connectionState = "disconnected";
    this.remotes.clear();

    if (this.heartbeatTimer !== undefined) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = undefined;
    }

    if (this.reconnectTimer === undefined) {
      this.reconnectTimer = setTimeout(() => {
        this.reconnectTimer = undefined;
        this.connect();
      }, RECONNECT_DELAY_MS);
    }
  }
}

