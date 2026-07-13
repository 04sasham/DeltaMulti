# Milestone 4.6 - Snapshot Candidate Analyzer

Date: 2026-07-13

## Goal

Add a synthetic-tested analyzer that ranks candidate memory offsets across multiple snapshot scenarios.

This helps answer questions like:

- Which offsets changed during a step?
- Which of those stayed stable during a direction-only turn?
- Which candidates appear consistently across repeated movement captures?

## Scenario Expectations

Each scenario declares whether a target field should change:

- `shouldChange`: the candidate should change between before/after snapshots.
- `shouldStayStable`: the candidate should not change between before/after snapshots.

For example, a possible player X search might use:

- `step-east`: `shouldChange`
- `turn-left`: `shouldStayStable`
- `menu-open`: `shouldStayStable`

## Output

For each candidate offset and width, the analyzer reports:

- matched changed scenarios
- violated changed scenarios
- matched stable scenarios
- violated stable scenarios
- score

Candidates with higher scores are better research leads, not verified addresses.

## Non-Goals

- No real RAM dumps in Git.
- No automatic promotion into `SoulSilverAddressMap`.
- No emulator integration.
- No memory writing.

## Completion Criteria

- Analyzer compiles under strict TypeScript.
- Synthetic tests cover changed and stable scenarios.
- Existing snapshot diff CLI and tests keep passing.
