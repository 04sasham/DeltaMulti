import { describe, expect, it } from "vitest";

import { diffSnapshots, widthToBytes } from "./diffSnapshots.js";
import { SnapshotDiffError } from "./types.js";

describe("diffSnapshots", () => {
  it("reports u8 changes", () => {
    const changes = diffSnapshots(Uint8Array.from([1, 2, 3]), Uint8Array.from([1, 9, 4]), {
      width: "u8",
    });

    expect(changes).toEqual([
      { after: 9, before: 2, delta: 7, offset: 1, width: "u8" },
      { after: 4, before: 3, delta: 1, offset: 2, width: "u8" },
    ]);
  });

  it("reports aligned u16le changes", () => {
    const changes = diffSnapshots(
      Uint8Array.from([0x34, 0x12, 0x78, 0x56]),
      Uint8Array.from([0x34, 0x12, 0x79, 0x56]),
      { width: "u16le" },
    );

    expect(changes).toEqual([{ after: 0x5679, before: 0x5678, delta: 1, offset: 2, width: "u16le" }]);
  });

  it("reports aligned u32le changes", () => {
    const changes = diffSnapshots(
      Uint8Array.from([0x78, 0x56, 0x34, 0x12, 0xef, 0xbe, 0xad, 0xde]),
      Uint8Array.from([0x79, 0x56, 0x34, 0x12, 0xef, 0xbe, 0xad, 0xde]),
      { width: "u32le" },
    );

    expect(changes).toEqual([{ after: 0x12345679, before: 0x12345678, delta: 1, offset: 0, width: "u32le" }]);
  });

  it("returns no changes for identical snapshots", () => {
    const bytes = Uint8Array.from([1, 2, 3, 4]);

    expect(diffSnapshots(bytes, bytes, { width: "u8" })).toEqual([]);
  });

  it("rejects size mismatches", () => {
    expect(() => diffSnapshots(Uint8Array.from([1]), Uint8Array.from([1, 2]), { width: "u8" })).toThrow(
      SnapshotDiffError,
    );
  });

  it("limits result count", () => {
    const changes = diffSnapshots(Uint8Array.from([1, 2, 3]), Uint8Array.from([4, 5, 6]), {
      maxChanges: 2,
      width: "u8",
    });

    expect(changes).toHaveLength(2);
  });
});

describe("widthToBytes", () => {
  it("maps diff widths to byte counts", () => {
    expect(widthToBytes("u8")).toBe(1);
    expect(widthToBytes("u16le")).toBe(2);
    expect(widthToBytes("u32le")).toBe(4);
  });
});
