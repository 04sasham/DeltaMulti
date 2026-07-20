# SoulSilver IPGE v0A Candidate Address Map

This directory stores researched address maps that can be consumed by the file-backed overlay source.

## `ipge-v0a-local-player-candidate.json`

Verified on 2026-07-13 with patched melonDS main RAM exports and the European SoulSilver `IPGE` ROM version `0x0A`.

Confirmed movement deltas:

| Scenario | X offset `1942910` | Y offset `1942918` |
| --- | ---: | ---: |
| east-one-tile | +1 | 0 |
| south-one-tile | 0 | +1 |
| west-one-tile | -1 | 0 |
| north-one-tile | 0 | -1 |

Two mirrored candidate pairs were also observed at `1943262/1943270` and `1943286/1943294`. They changed with the same directional pattern, but they are not promoted yet because we have not identified whether they are object copies, script-facing structs, or cached coordinate representations.

Confirmed facing decode:

| Direction | Value |
| --- | ---: |
| up | 0 |
| down | 1 |
| left | 2 |
| right | 3 |

The promoted facing offset is `2760708`. Mirrored facing candidates were also observed at `2760712`, `2760716`, `2760832`, `2760932`, `2779908`, `3358014`, and `3358018`. They are not promoted until we identify which copies are authoritative.

Local player tile `x`, tile `y`, and `facing` are enabled in the map. Map id, movement state, battle state, menu state, and save state remain omitted until independently verified.
