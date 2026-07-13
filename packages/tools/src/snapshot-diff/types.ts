import type { AddressSpace } from "@soulsilver-online/shared";

export type DiffWidth = "u8" | "u16le" | "u32le";

export interface RomSnapshotProfile {
  readonly gameCode: string;
  readonly romVersion: string;
  readonly sha256: string;
}

export interface EmulatorSnapshotProfile {
  readonly name: string;
  readonly versionOrCommit: string;
}

export interface SnapshotMetadata {
  readonly rom: RomSnapshotProfile;
  readonly emulator: EmulatorSnapshotProfile;
  readonly snapshot: {
    readonly scenario: string;
    readonly addressSpace: AddressSpace;
    readonly expectedChange: string;
    readonly notes?: string;
  };
}

export interface SnapshotDiffOptions {
  readonly width: DiffWidth;
  readonly maxChanges?: number;
}

export interface SnapshotChange {
  readonly offset: number;
  readonly width: DiffWidth;
  readonly before: number;
  readonly after: number;
  readonly delta: number;
}

export class SnapshotDiffError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "SnapshotDiffError";
  }
}
