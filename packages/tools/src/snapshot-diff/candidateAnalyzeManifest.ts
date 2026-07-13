import { dirname, resolve } from "node:path";

import { analyzeCandidates, type SnapshotScenario } from "./analyzeCandidates.js";
import { type CandidateSignal } from "./analyzeCandidates.js";
import { type DiffWidth } from "./types.js";

export interface CandidateAnalyzeManifest {
  readonly width: DiffWidth;
  readonly maxCandidates?: number;
  readonly scenarios: readonly CandidateAnalyzeManifestScenario[];
}

export interface CandidateAnalyzeManifestScenario {
  readonly name: string;
  readonly expectation: "shouldChange" | "shouldStayStable";
  readonly beforePath: string;
  readonly afterPath: string;
}

export interface CandidateAnalyzeResult {
  readonly candidates: readonly CandidateSignal[];
  readonly count: number;
}

export type BinaryFileReader = (path: string) => Promise<Uint8Array>;

export function parseCandidateAnalyzeManifest(json: string): CandidateAnalyzeManifest {
  const parsed: unknown = JSON.parse(json);

  if (!isRecord(parsed)) {
    throw new Error("Candidate analyzer manifest must be a JSON object.");
  }

  const width = parseWidth(parsed.width);
  const maxCandidates = parseOptionalPositiveInteger(parsed.maxCandidates, "maxCandidates");
  const scenarios = parseScenarios(parsed.scenarios);

  if (maxCandidates === undefined) {
    return { scenarios, width };
  }

  return { maxCandidates, scenarios, width };
}

export async function analyzeCandidateManifest(
  manifestPath: string,
  manifest: CandidateAnalyzeManifest,
  readBinaryFile: BinaryFileReader,
): Promise<CandidateAnalyzeResult> {
  const baseDirectory = dirname(resolve(manifestPath));
  const scenarios = await Promise.all(
    manifest.scenarios.map(async (scenario): Promise<SnapshotScenario> => ({
      after: await readBinaryFile(resolve(baseDirectory, scenario.afterPath)),
      before: await readBinaryFile(resolve(baseDirectory, scenario.beforePath)),
      expectation: scenario.expectation,
      name: scenario.name,
    })),
  );

  const candidates = analyzeCandidates(
    scenarios,
    manifest.maxCandidates === undefined
      ? { width: manifest.width }
      : { maxCandidates: manifest.maxCandidates, width: manifest.width },
  );

  return { candidates, count: candidates.length };
}

function parseScenarios(value: unknown): readonly CandidateAnalyzeManifestScenario[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error("Candidate analyzer manifest requires at least one scenario.");
  }

  return value.map(parseScenario);
}

function parseScenario(value: unknown, index: number): CandidateAnalyzeManifestScenario {
  if (!isRecord(value)) {
    throw new Error(`Scenario ${index} must be an object.`);
  }

  return {
    afterPath: parseString(value.afterPath, `scenarios[${index}].afterPath`),
    beforePath: parseString(value.beforePath, `scenarios[${index}].beforePath`),
    expectation: parseExpectation(value.expectation, `scenarios[${index}].expectation`),
    name: parseString(value.name, `scenarios[${index}].name`),
  };
}

function parseWidth(value: unknown): DiffWidth {
  if (value === "u8" || value === "u16le" || value === "u32le") {
    return value;
  }

  throw new Error("Manifest width must be one of: u8, u16le, u32le.");
}

function parseExpectation(value: unknown, label: string): "shouldChange" | "shouldStayStable" {
  if (value === "shouldChange" || value === "shouldStayStable") {
    return value;
  }

  throw new Error(`${label} must be shouldChange or shouldStayStable.`);
}

function parseString(value: unknown, label: string): string {
  if (typeof value === "string" && value.length > 0) {
    return value;
  }

  throw new Error(`${label} must be a non-empty string.`);
}

function parseOptionalPositiveInteger(value: unknown, label: string): number | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value === "number" && Number.isSafeInteger(value) && value > 0) {
    return value;
  }

  throw new Error(`${label} must be a positive integer when provided.`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
