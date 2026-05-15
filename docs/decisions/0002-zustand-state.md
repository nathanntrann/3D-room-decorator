# 0002. Zustand for global state

Date: 2026-05-12
Status: Accepted

## Context

DOM panels (catalog, inspector, toolbar) and R3F scene components all need to read and
mutate the same design state. We also need persistence side effects.

## Decision

Use **Zustand**. A single store (`useDesignStore`) exposes the design plus UI state
(selection, tool, units, transient collision set). Components subscribe to narrow
slices.

## Alternatives considered

- **React Context** — Re-renders the whole subtree on every change; bad for R3F at
  60 fps.
- **Redux Toolkit** — Heavier than this app needs; ceremony for little benefit.
- **Jotai / Recoil** — Atom-per-piece would work but spreads design state across many
  atoms, complicating save/load.

## Consequences

- Persistence is a single `store.subscribe` line that flushes to localStorage.
- Tests can call `useDesignStore.setState({ … })` directly without a Provider.
- If state grows large, split into slices (selector-based) before considering a
  different library.
