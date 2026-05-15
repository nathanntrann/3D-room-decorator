# PATTERNS.md

Architectural conventions used in this codebase. These are general React + 3D editor
practices — documented here so future contributors don't have to reverse-engineer
intent.

---

## Patterns in use

### Single-source-of-truth wire schema with Zod
Define the serialized design once with Zod; derive TypeScript types from it; use the
same schema for save-files, share-links, and autosave. Eliminates drift between
formats and gives runtime validation of untrusted inputs for free.

See [src/persistence/schema.ts](src/persistence/schema.ts) and
[src/persistence/io.ts](src/persistence/io.ts).

### Pure spatial-math layer, React-free
Geometry helpers (AABB, footprint, clamp, snap, overlap, distance) live in plain
TypeScript modules with no React or DOM imports. UI imports from math; math never
imports from UI. Math is unit-tested without JSDOM, so tests stay fast.

See [src/scene/collision.ts](src/scene/collision.ts) and
[src/measure/units.ts](src/measure/units.ts).

### Named scene objects for gizmo lookup
Interactive groups are tagged with names like `furniture:<id>` so the transform
controller can find them via `scene.getObjectByName(...)` without prop-drilling refs
through the furniture list.

See [src/scene/Furniture.tsx](src/scene/Furniture.tsx) and
[src/controls/TransformGizmo.tsx](src/controls/TransformGizmo.tsx).

### Tool-modal click router
A `tool` enum in the store determines how the same scene interprets pointer events
(select vs. measure). One switch in the scene root routes the click — adding tools
doesn't require touching every clickable mesh.

See [src/scene/SceneRoot.tsx](src/scene/SceneRoot.tsx).

### Microtask-debounced autosave via store subscription
The store subscribes to itself at module load and flushes to `localStorage` on the
next microtask after any design change. No `save()` calls scattered through actions;
bursts (e.g., drag updates) collapse to a single write.

See bottom of [src/state/designStore.ts](src/state/designStore.ts).

### Hash-payload sharing with sanitized decode
The design is encoded as base64url JSON in the URL hash. On decode it passes
through Zod, so a malformed or malicious payload can't crash the app — invalid
input falls back to defaults. Zero-backend; the fragment never hits a server.

See `buildShareLink` / `readDesignFromHash` / `parseDesign` in
[src/persistence/io.ts](src/persistence/io.ts).

### Versioned wire envelope
Every serialized payload carries an integer `version` field. Breaking schema
changes bump it and ship a migrator from older versions to current, so old links
keep working and new payloads on older builds fail gracefully.

See `SCHEMA_VERSION` in [src/persistence/schema.ts](src/persistence/schema.ts).
Migrators will live next to `parseDesign` when needed.

### Invariants enforced at the write site, not via effects
Derived/constrained values (e.g., furniture `y = size.y / 2`, position clamped to
room interior) are enforced in the action that writes them — not via `useEffect`
reactions. This avoids stale-derived-state bugs and keeps the store predictable.

See `onObjectChange` in [src/controls/TransformGizmo.tsx](src/controls/TransformGizmo.tsx).

### Units in meters everywhere; convert only at the display edge
All stored numbers are SI meters. The unit toggle (`m` / `ft-in`) is a presentation
concern handled by `formatLength()`. No two parts of the codebase ever disagree on
units.

See [src/measure/units.ts](src/measure/units.ts).
