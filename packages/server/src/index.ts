import {
  NetworkPacketType,
  createHeartbeat,
  createPeerId,
  createPlayerJoined,
  createPlayerLeft,
  createServerWelcome,
  parseNetworkPacket,
  serializeNetworkPacket,
  type NetworkPacket,
} from "@soulsilver-online/shared";
import { WebSocketServer, type RawData, type WebSocket } from "ws";

const DEFAULT_PORT = 3979;
const HEARTBEAT_INTERVAL_MS = 10_000;

interface Peer {
  readonly id: string;
  displayName: string;
  readonly socket: WebSocket;
}

export interface RelayServerOptions {
  readonly port: number;
}

export class RelayServer {
  private readonly peers = new Map<string, Peer>();
  private readonly server: WebSocketServer;
  private readonly heartbeatTimer: NodeJS.Timeout;

  public constructor(options: RelayServerOptions) {
    this.server = new WebSocketServer({ port: options.port });
    this.server.on("connection", (socket) => this.addPeer(socket));
    this.heartbeatTimer = setInterval(() => this.broadcast(createHeartbeat()), HEARTBEAT_INTERVAL_MS);
  }

  public close(): void {
    clearInterval(this.heartbeatTimer);
    this.server.close();
  }

  private addPeer(socket: WebSocket): void {
    const peer: Peer = {
      displayName: "Player",
      id: createPeerId(),
      socket,
    };

    this.peers.set(peer.id, peer);
    this.send(peer, createServerWelcome(peer.id));

    for (const existingPeer of this.peers.values()) {
      if (existingPeer.id !== peer.id) {
        this.send(peer, createPlayerJoined(existingPeer.id, existingPeer.displayName));
      }
    }

    socket.on("message", (data) => this.handleMessage(peer, data));
    socket.on("close", () => this.removePeer(peer));
    socket.on("error", () => this.removePeer(peer));
  }

  private handleMessage(peer: Peer, data: RawData): void {
    const packet = parseNetworkPacket(data.toString("utf8"));
    if (packet === null) {
      return;
    }

    switch (packet.type) {
      case NetworkPacketType.ClientHello:
        peer.displayName = packet.displayName;
        this.broadcast(createPlayerJoined(peer.id, peer.displayName), peer.id);
        return;
      case NetworkPacketType.PlayerPosition:
        this.broadcast({ ...packet, peerId: peer.id }, peer.id);
        return;
      case NetworkPacketType.Heartbeat:
        this.send(peer, createHeartbeat());
        return;
      default:
        return;
    }
  }

  private removePeer(peer: Peer): void {
    if (!this.peers.delete(peer.id)) {
      return;
    }

    this.broadcast(createPlayerLeft(peer.id));
  }

  private broadcast(packet: NetworkPacket, exceptPeerId?: string): void {
    for (const peer of this.peers.values()) {
      if (peer.id !== exceptPeerId) {
        this.send(peer, packet);
      }
    }
  }

  private send(peer: Peer, packet: NetworkPacket): void {
    if (peer.socket.readyState === peer.socket.OPEN) {
      peer.socket.send(serializeNetworkPacket(packet));
    }
  }
}

function readPort(): number {
  const rawPort = process.env.SOULSILVER_ONLINE_PORT;
  if (rawPort === undefined) {
    return DEFAULT_PORT;
  }

  const port = Number.parseInt(rawPort, 10);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error(`Invalid SOULSILVER_ONLINE_PORT: ${rawPort}`);
  }

  return port;
}

const port = readPort();
new RelayServer({ port });
console.log(`SoulSilver Online relay listening on ws://127.0.0.1:${port}`);
