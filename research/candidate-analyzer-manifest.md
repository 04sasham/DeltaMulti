# Candidate Analyzer CLI Manifest

Date: 2026-07-13

## Purpose

Define the local JSON format consumed by the candidate analyzer CLI.

The manifest should live beside local untracked snapshots, for example:

```text
work/local/snapshots/ipge-v0a/player-x/manifest.json
```

## Example

```json
{
  "width": "u16le",
  "maxCandidates": 25,
  "scenarios": [
    {
      "name": "step-east",
      "expectation": "shouldChange",
      "beforePath": "001-step-east-before.bin",
      "afterPath": "001-step-east-after.bin"
    },
    {
      "name": "turn-left",
      "expectation": "shouldStayStable",
      "beforePath": "002-turn-left-before.bin",
      "afterPath": "002-turn-left-after.bin"
    }
  ]
}
```

Relative paths resolve from the manifest file's directory.

## CLI

```powershell
corepack pnpm --filter @soulsilver-online/tools candidate-analyze work/local/snapshots/ipge-v0a/player-x/manifest.json
```

The CLI prints JSON:

```json
{
  "candidates": [],
  "count": 0
}
```

## Rules

- Do not commit manifests that reference real RAM dumps.
- Do not commit real RAM dumps.
- Use synthetic manifests only in tests.
- Candidate output is research guidance, not verified address-map data.
