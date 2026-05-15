# 0001. Use React Three Fiber over plain Three.js

Date: 2026-05-12
Status: Accepted

## Context

We need a 3D scene with selectable, transformable objects and DOM UI panels alongside.
Plain Three.js is well-known but couples imperative scene-graph code with imperative
React-state flow, which leads to manual sync logic.

## Decision

Use **React Three Fiber** (R3F) plus **@react-three/drei**. The scene is a React
component tree; objects derive their position/rotation from the Zustand store.

## Alternatives considered

- **Plain Three.js** — More direct, but every object becomes a manual reconciler.
- **Babylon.js** — Great editor tooling, but heavier API surface and worse React
  ergonomics for this use case.
- **PlayCanvas / Unity WebGL** — Overkill for a furniture decorator.

## Consequences

- Stateless rendering: re-rendering the design produces the same scene. Easy to share.
- We rely on drei for common helpers (`TransformControls`, `OrbitControls`, `Grid`,
  `Line`, `Html`). Replacing them requires non-trivial rewrites.
- Performance budget: each furniture piece is a React component. Up to a few hundred
  is fine; beyond that switch to instanced meshes (see HANDOFF "Next up").
