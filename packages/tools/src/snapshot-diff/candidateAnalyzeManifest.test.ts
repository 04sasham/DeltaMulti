import { describe, expect, it } from "vitest";

import { analyzeCandidateManifest, parseCandidateAnalyzeManifest } from "./candidateAnalyzeManifest.js";

describe("parseCandidateAnalyzeManifest", () => {
  it("parses a valid manifest", () => {
    const manifest = parseCandidateAnalyzeManifest(
      JSON.stringify({
        maxCandidates: 5,
        scenarios: [
          {
            afterPath: "step-after.bin",
            beforePath: "step-before.bin",
            expectation: "shouldChange",
            name: "step-east",
          },
        ],
        width: "u16le",
      }),
    );

    expect(manifest).toEqual({
      maxCandidates: 5,
      scenarios: [
        {
          afterPath: "step-after.bin",
          beforePath: "step-before.bin",
          expectation: "shouldChange",
          name: "step-east",
        },
      ],
      width: "u16le",
    });
  });

  it("rejects missing scenarios", () => {
    expect(() => parseCandidateAnalyzeManifest(JSON.stringify({ scenarios: [], width: "u8" }))).toThrow(
      "at least one scenario",
    );
  });

  it("rejects invalid width", () => {
    expect(() =>
      parseCandidateAnalyzeManifest(
        JSON.stringify({
          scenarios: [
            {
              afterPath: "after.bin",
              beforePath: "before.bin",
              expectation: "shouldChange",
              name: "step",
            },
          ],
          width: "u64le",
        }),
      ),
    ).toThrow("Manifest width");
  });
});

describe("analyzeCandidateManifest", () => {
  it("loads relative paths and analyzes candidates", async () => {
    const manifestPath = "C:/experiments/player-x/manifest.json";
    const manifest = parseCandidateAnalyzeManifest(
      JSON.stringify({
        maxCandidates: 1,
        scenarios: [
          {
            afterPath: "step-after.bin",
            beforePath: "step-before.bin",
            expectation: "shouldChange",
            name: "step-east",
          },
          {
            afterPath: "turn-after.bin",
            beforePath: "turn-before.bin",
            expectation: "shouldStayStable",
            name: "turn-left",
          },
        ],
        width: "u8",
      }),
    );

    const files = new Map<string, Uint8Array>([
      ["C:\\experiments\\player-x\\step-before.bin", Uint8Array.from([1, 2, 3])],
      ["C:\\experiments\\player-x\\step-after.bin", Uint8Array.from([1, 9, 3])],
      ["C:\\experiments\\player-x\\turn-before.bin", Uint8Array.from([1, 2, 3])],
      ["C:\\experiments\\player-x\\turn-after.bin", Uint8Array.from([1, 2, 4])],
    ]);

    const result = await analyzeCandidateManifest(manifestPath, manifest, async (path) => {
      const bytes = files.get(path);
      if (bytes === undefined) {
        throw new Error(`Unexpected path ${path}`);
      }

      return bytes;
    });

    expect(result.count).toBe(1);
    expect(result.candidates[0]).toMatchObject({
      matchedChangedScenarios: ["step-east"],
      matchedStableScenarios: ["turn-left"],
      offset: 1,
      score: 3,
    });
  });
});
