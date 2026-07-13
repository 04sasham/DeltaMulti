import { describe, expect, it } from "vitest";

import { analyzeCandidates } from "./analyzeCandidates.js";
import { SnapshotDiffError } from "./types.js";

describe("analyzeCandidates", () => {
  it("ranks offsets that change when expected and stay stable when expected", () => {
    const candidates = analyzeCandidates(
      [
        {
          after: Uint8Array.from([10, 20, 99, 40]),
          before: Uint8Array.from([10, 20, 30, 40]),
          expectation: "shouldChange",
          name: "step-east",
        },
        {
          after: Uint8Array.from([10, 21, 30, 40]),
          before: Uint8Array.from([10, 20, 30, 40]),
          expectation: "shouldStayStable",
          name: "turn-left",
        },
        {
          after: Uint8Array.from([10, 20, 30, 41]),
          before: Uint8Array.from([10, 20, 30, 40]),
          expectation: "shouldStayStable",
          name: "menu-open",
        },
      ],
      { width: "u8" },
    );

    expect(candidates[0]).toMatchObject({
      matchedChangedScenarios: ["step-east"],
      matchedStableScenarios: ["turn-left", "menu-open"],
      offset: 2,
      score: 4,
      violatedStableScenarios: [],
      width: "u8",
    });
  });

  it("penalizes offsets that change during stable scenarios", () => {
    const candidates = analyzeCandidates(
      [
        {
          after: Uint8Array.from([9, 2]),
          before: Uint8Array.from([1, 2]),
          expectation: "shouldChange",
          name: "step-east",
        },
        {
          after: Uint8Array.from([8, 2]),
          before: Uint8Array.from([1, 2]),
          expectation: "shouldStayStable",
          name: "menu-open",
        },
      ],
      { width: "u8" },
    );

    expect(candidates[0]).toMatchObject({
      matchedChangedScenarios: ["step-east"],
      offset: 0,
      score: 1,
      violatedStableScenarios: ["menu-open"],
    });
  });

  it("supports u16le candidate analysis", () => {
    const candidates = analyzeCandidates(
      [
        {
          after: Uint8Array.from([0x35, 0x12, 0x78, 0x56]),
          before: Uint8Array.from([0x34, 0x12, 0x78, 0x56]),
          expectation: "shouldChange",
          name: "step-east",
        },
        {
          after: Uint8Array.from([0x34, 0x12, 0x79, 0x56]),
          before: Uint8Array.from([0x34, 0x12, 0x78, 0x56]),
          expectation: "shouldStayStable",
          name: "turn-left",
        },
      ],
      { width: "u16le" },
    );

    expect(candidates[0]).toMatchObject({
      offset: 0,
      sampleChanges: [{ after: 0x1235, before: 0x1234, delta: 1, offset: 0, width: "u16le" }],
      width: "u16le",
    });
  });

  it("limits candidate count", () => {
    const candidates = analyzeCandidates(
      [
        {
          after: Uint8Array.from([9, 8, 7]),
          before: Uint8Array.from([1, 2, 3]),
          expectation: "shouldChange",
          name: "step-east",
        },
      ],
      { maxCandidates: 2, width: "u8" },
    );

    expect(candidates).toHaveLength(2);
  });

  it("rejects inconsistent scenario sizes", () => {
    expect(() =>
      analyzeCandidates(
        [
          {
            after: Uint8Array.from([1]),
            before: Uint8Array.from([0]),
            expectation: "shouldChange",
            name: "short",
          },
          {
            after: Uint8Array.from([1, 2]),
            before: Uint8Array.from([0, 2]),
            expectation: "shouldChange",
            name: "long",
          },
        ],
        { width: "u8" },
      ),
    ).toThrow(SnapshotDiffError);
  });
});
