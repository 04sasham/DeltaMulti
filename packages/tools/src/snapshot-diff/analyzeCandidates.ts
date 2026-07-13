import { diffSnapshots, widthToBytes } from "./diffSnapshots.js";
import { type DiffWidth, type SnapshotChange, SnapshotDiffError } from "./types.js";

export type ScenarioExpectation = "shouldChange" | "shouldStayStable";

export interface SnapshotScenario {
  readonly name: string;
  readonly expectation: ScenarioExpectation;
  readonly before: Uint8Array;
  readonly after: Uint8Array;
}

export interface CandidateAnalysisOptions {
  readonly width: DiffWidth;
  readonly maxCandidates?: number;
}

export interface CandidateSignal {
  readonly offset: number;
  readonly width: DiffWidth;
  readonly score: number;
  readonly matchedChangedScenarios: readonly string[];
  readonly violatedChangedScenarios: readonly string[];
  readonly matchedStableScenarios: readonly string[];
  readonly violatedStableScenarios: readonly string[];
  readonly sampleChanges: readonly SnapshotChange[];
}

interface MutableCandidateSignal {
  readonly offset: number;
  readonly width: DiffWidth;
  score: number;
  readonly matchedChangedScenarios: string[];
  readonly violatedChangedScenarios: string[];
  readonly matchedStableScenarios: string[];
  readonly violatedStableScenarios: string[];
  readonly sampleChanges: SnapshotChange[];
}

export function analyzeCandidates(
  scenarios: readonly SnapshotScenario[],
  options: CandidateAnalysisOptions,
): readonly CandidateSignal[] {
  const firstScenario = scenarios[0];
  if (firstScenario === undefined) {
    return [];
  }

  assertSameSnapshotSize(scenarios);

  const widthBytes = widthToBytes(options.width);
  const candidates = new Map<number, MutableCandidateSignal>();
  const scenarioChanges = scenarios.map((scenario) => ({
    changesByOffset: changesByOffset(scenario, options.width),
    scenario,
  }));

  for (let offset = 0; offset + widthBytes <= firstScenario.before.byteLength; offset += widthBytes) {
    const candidate = createCandidate(offset, options.width);

    for (const { changesByOffset: changes, scenario } of scenarioChanges) {
      const change = changes.get(offset);
      recordScenario(candidate, scenario, change);
    }

    if (candidate.score > 0 || candidate.sampleChanges.length > 0) {
      candidates.set(offset, candidate);
    }
  }

  const sorted = [...candidates.values()].sort(compareCandidates);
  const maxCandidates = options.maxCandidates ?? sorted.length;
  return sorted.slice(0, maxCandidates).map(freezeCandidate);
}

function assertSameSnapshotSize(scenarios: readonly SnapshotScenario[]): void {
  const expectedSize = scenarios[0]?.before.byteLength;
  if (expectedSize === undefined) {
    return;
  }

  for (const scenario of scenarios) {
    if (scenario.before.byteLength !== expectedSize || scenario.after.byteLength !== expectedSize) {
      throw new SnapshotDiffError(`scenario snapshot sizes differ: ${scenario.name}`);
    }
  }
}

function changesByOffset(scenario: SnapshotScenario, width: DiffWidth): ReadonlyMap<number, SnapshotChange> {
  const changes = diffSnapshots(scenario.before, scenario.after, { width });
  return new Map(changes.map((change) => [change.offset, change]));
}

function createCandidate(offset: number, width: DiffWidth): MutableCandidateSignal {
  return {
    matchedChangedScenarios: [],
    matchedStableScenarios: [],
    offset,
    sampleChanges: [],
    score: 0,
    violatedChangedScenarios: [],
    violatedStableScenarios: [],
    width,
  };
}

function recordScenario(
  candidate: MutableCandidateSignal,
  scenario: SnapshotScenario,
  change: SnapshotChange | undefined,
): void {
  const didChange = change !== undefined;

  if (scenario.expectation === "shouldChange") {
    if (didChange) {
      candidate.matchedChangedScenarios.push(scenario.name);
      candidate.sampleChanges.push(change);
      candidate.score += 2;
    } else {
      candidate.violatedChangedScenarios.push(scenario.name);
      candidate.score -= 2;
    }

    return;
  }

  if (didChange) {
    candidate.violatedStableScenarios.push(scenario.name);
    candidate.sampleChanges.push(change);
    candidate.score -= 1;
  } else {
    candidate.matchedStableScenarios.push(scenario.name);
    candidate.score += 1;
  }
}

function compareCandidates(left: MutableCandidateSignal, right: MutableCandidateSignal): number {
  if (right.score !== left.score) {
    return right.score - left.score;
  }

  if (right.matchedChangedScenarios.length !== left.matchedChangedScenarios.length) {
    return right.matchedChangedScenarios.length - left.matchedChangedScenarios.length;
  }

  return left.offset - right.offset;
}

function freezeCandidate(candidate: MutableCandidateSignal): CandidateSignal {
  return {
    matchedChangedScenarios: [...candidate.matchedChangedScenarios],
    matchedStableScenarios: [...candidate.matchedStableScenarios],
    offset: candidate.offset,
    sampleChanges: [...candidate.sampleChanges],
    score: candidate.score,
    violatedChangedScenarios: [...candidate.violatedChangedScenarios],
    violatedStableScenarios: [...candidate.violatedStableScenarios],
    width: candidate.width,
  };
}
