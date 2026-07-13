import type { DebugOverlaySnapshot } from "./debugStateContract.js";
import { FixtureDebugStateSource } from "./fixtureDebugStateSource.js";
import { MultiplayerDebugClient } from "./multiplayerDebugClient.js";

export class MultiplayerDebugStateSource {
  private readonly fixtureSource = new FixtureDebugStateSource();
  private readonly client: MultiplayerDebugClient;

  public constructor(url: string, displayName: string) {
    this.client = new MultiplayerDebugClient(url, displayName);
    this.client.start();
  }

  public read(): DebugOverlaySnapshot {
    const snapshot = this.fixtureSource.read();
    this.client.publish(snapshot);

    return {
      ...snapshot,
      connection: this.client.state === "connected" ? "connected" : this.client.state,
      remotePlayers: this.client.readRemotePlayers(),
    };
  }
}
