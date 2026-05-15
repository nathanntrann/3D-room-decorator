# 0003. Zod as the single wire-format source of truth

Date: 2026-05-12
Status: Accepted

## Context

The same payload shape is used by file save/load, the share-by-link URL hash, and
localStorage autosave. We want runtime validation of untrusted inputs (loaded files,
share links) without duplicating type definitions.

## Decision

Define schemas with **Zod** in `src/persistence/schema.ts` and derive TypeScript types
via `z.infer`. All inbound payloads pass through `parseDesign(...)` before reaching
the store.

A monotonically increasing `SCHEMA_VERSION` literal is part of every payload.
Breaking changes require bumping the version and adding a migrator in `io.ts`.

## Alternatives considered

- **Hand-written TS types + manual validation** — Drifts; easy to forget validation
  on load paths.
- **JSON Schema + ajv** — More verbose, no TS inference, larger dep.
- **Valibot** — Lighter than Zod but smaller ecosystem; not worth the swap yet.

## Consequences

- Bumping the schema is a deliberate, version-controlled event.
- A malformed share link cannot brick the app — `parseDesign` falls back to
  `DEFAULT_DESIGN`.
- The schema does **not** validate spatial constraints (footprint inside room, etc.).
  That stays in `scene/collision.ts` and is enforced at mutation time.
