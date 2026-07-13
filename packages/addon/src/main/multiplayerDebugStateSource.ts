import type { DebugOverlaySnapshot } from "./debugStateContract.js";
import { FixtureDebugStateSource } from "./fixtureDebugStateSource.js";
import { MultiplayerDebugClient } from "./multiplayerDebugClient.js";

export interface LocalDebugStateSource {
  read(): DebugOverlaySnapshot;
}

export interface MultiplayerDebugStateSourceOptions {
  readonly publishLocalState?: boolean;
}

export class MultiplayerDebugStateSource {
  private readonly client: MultiplayerDebugClient;
  private readonly localSource: LocalDebugStateSource;
  private readonly publishLocalState: boolean;

  public constructor(
    url: string,
    displayName: string,
    localSource: LocalDebugStateSource = new FixtureDebugStateSource(),
    options: MultiplayerDebugStateSourceOptions = {},
  ) {
    this.client = new MultiplayerDebugClient(url, displayName);
    this.localSource = localSource;
    this.publishLocalState = options.publishLocalState ?? true;
    this.client.start();
  }

  public read(): DebugOverlaySnapshot {
    const snapshot = this.localSource.read();
    if (this.publishLocalState) {
      this.client.publish(snapshot);
    }

    return {
      ...snapshot,
      connection: this.client.state === "connected" ? "connected" : this.client.state,
      remotePlayers: this.client.readRemotePlayers(),
    };
  }
}
