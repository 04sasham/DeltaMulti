# Milestone 4.5 - Snapshot Diff Tool

Date: 2026-07-13

## Goal

Create a local-only RAM snapshot diffing tool that can compare two binary snapshots and report changed offsets.

This milestone supports reverse-engineering workflows without committing ROMs, saves, save states, or RAM dumps.

## Supported Reads

- `u8`
- `u16le`
- `u32le`

## Tool Scope

The tool accepts two binary buffers and produces structured changes:

- offset
- width
- before value
- after value
- delta

A CLI wrapper can read local files, but tests must use synthetic bytes only.

## Metadata

Snapshot metadata describes context without storing copyrighted data:

- ROM game code
- ROM version
- ROM hash
- emulator/source name
- emulator/source version
- scenario name
- address space
- expected change
- notes

## Non-Goals

- No emulator integration.
- No automatic address promotion.
- No real snapshot fixtures in Git.
- No SoulSilver address guesses.
- No memory writing.

## Candidate Use

A changed offset is only a candidate. It can become part of a SoulSilver address map only after repeated validation documented in `research/ram-snapshot-plan.md`.

## Completion Criteria

- Tools package compiles under strict TypeScript.
- Unit tests cover byte, u16le, and u32le diffs.
- Unit tests cover unchanged buffers, size mismatch, and max result limiting.
- Workspace checks pass.
