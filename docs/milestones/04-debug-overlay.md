# Milestone 4 - Debug Overlay

Date: 2026-07-13

## Goal

Create an Electron debug overlay that displays live state values.

This milestone uses fixture-backed state. It does not connect to Delta, melonDS, the ROM, or live memory. The overlay exercises the app surface and update loop that future emulator adapters will feed.

## Displayed Values

- Player X
- Player Y
- Current map
- Facing direction
- Movement state
- Running state
- Battle state
- Menu state
- Save state
- FPS
- Connection state

## Design

The addon package contains two runtime surfaces:

- Electron main process: owns the window and exposes a typed IPC method for the current debug state.
- Renderer process: polls the IPC method and renders the latest snapshot.

The current provider is synthetic and deterministic. It increments player coordinates and rotates a few state values so the UI proves it can update in real time.

## Non-Goals

- No live emulator memory reads.
- No memory writes.
- No networking.
- No ghost player rendering.
- No ROM-specific address map.

## Future Adapter Path

The fixture source should eventually be replaced by an adapter stack:

```text
Delta/MelonDS memory source
  -> MemoryProvider
  -> SoulSilverStateReader
  -> DebugOverlayState
  -> Electron renderer
```

## Completion Criteria

- Addon package compiles under TypeScript.
- Renderer build completes with Vite.
- Workspace checks pass.
- Overlay can run locally through the addon package scripts.
