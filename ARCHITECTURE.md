# Architecture

## High-level

```
┌─────────────────────────────────────────────────────────────────┐
│                            App.tsx                              │
│  ┌─────────────┐    ┌─────────────────────┐    ┌─────────────┐  │
│  │ Catalog     │    │  SceneRoot (R3F)    │    │ Inspector   │  │
│  │ Panel       │    │   - Room            │    │ Panel       │  │
│  │ (DOM)       │    │   - Furniture[]     │    │ (DOM)       │  │
│  │             │    │   - TransformGizmo  │    │             │  │
│  │             │    │   - MeasureOverlay  │    │             │  │
│  └──────┬──────┘    └──────────┬──────────┘    └──────┬──────┘  │
│         │                      │                      │         │
│         └──────────────┬───────┴──────────┬───────────┘         │
│                        ▼                  ▼                     │
│                ┌─────────────────────────────┐                  │
│                │   useDesignStore (zustand)  │                  │
│                │   - design (Zod)            │                  │
│                │   - selectedId, tool, units │                  │
│                │   - collidingIds            │                  │
│                └────────────┬────────────────┘                  │
│                             │ autosave subscription             │
│                             ▼                                   │
│           ┌──────────────────────────────────┐                  │
│           │  persistence/io.ts               │                  │
│           │  localStorage / file / URL hash  │                  │
│           └──────────────────────────────────┘                  │
└─────────────────────────────────────────────────────────────────┘
```

## Module responsibilities

| Module | Responsibility |
| --- | --- |
| `catalog/` | Static metadata for placeable furniture. No runtime state. |
| `persistence/schema.ts` | Zod schema — **the single source of truth** for the wire format. |
| `persistence/io.ts` | Serialization, autosave, file save/load, share-by-link. |
| `state/designStore.ts` | Zustand store. UI + design state. Subscribes to itself for autosave. |
| `measure/` | Pure functions: unit conversion, distance, midpoint. |
| `scene/collision.ts` | Pure functions: footprint AABB, room clamp, wall snap, overlap. |
| `scene/Room.tsx` | Procedural floor + 4 walls. |
| `scene/Furniture.tsx` | Renders one furniture instance. Naming convention: `furniture:<id>`. |
| `scene/MeasureOverlay.tsx` | Visualizes the active two-point measurement. |
| `scene/SceneRoot.tsx` | R3F `<Canvas>` + lights + camera + composes children. Owns scene-click routing per tool. |
| `controls/TransformGizmo.tsx` | Binds drei's `TransformControls` to the selected furniture group; writes back through `clampToRoom` + `snapToWalls` + collision check. |
| `ui/CatalogPanel.tsx` | Left DOM panel: pick a piece to spawn. |
| `ui/InspectorPanel.tsx` | Right DOM panel: room dims, selection props, clearance, save/load/share. |
| `ui/Toolbar.tsx` | Overlay buttons: Select / Measure. |
| `App.tsx` | Layout, keyboard shortcuts, hash-load bootstrap. |

## Data flow

1. **Mutation path**: any panel or scene interaction calls a store action
   (`addFurniture`, `updateFurniture`, etc.).
2. **Render path**: components subscribe to specific slices via `useDesignStore(s => …)`.
3. **Persist path**: a `useDesignStore.subscribe` listener writes the latest design
   to localStorage on the next microtask after every change.
4. **Bootstrap path**: store initialization checks `readDesignFromHash()` first, then
   `loadAutosave()`, then falls back to `DEFAULT_DESIGN`.

## Key invariants

- A furniture's `position[1]` is always `size.y / 2` after any user action. The gizmo
  handler enforces this; never write a different y from elsewhere.
- A furniture's footprint never extends past the room walls. The gizmo handler clamps;
  the schema does **not** validate this (intentional — the user can shrink a room
  smaller than its furniture; the next drag will re-clamp).
- `collidingIds` is **transient** — it's recomputed during drag and never persisted.

## Extension points

- **GLB models**: add `model?: string` to `CatalogItem`; in `Furniture.tsx` swap the
  `<boxGeometry>` for a `useGLTF`-loaded scene wrapped in `<Suspense>`. Keep the
  AABB based on `CatalogItem.size` for collision so geometry can be swapped without
  affecting layout logic.
- **Undo / redo**: wrap each mutating action with a command-stack middleware in
  `designStore.ts`. Don't try to diff state; record `(action, args, inverse)` triples.
- **New tools**: extend the `Tool` union and add a case to `SceneRoot.onSceneClick`.
- **Schema changes**: bump `SCHEMA_VERSION`, write a migrator in `persistence/io.ts`,
  add an ADR.

See [docs/decisions/](docs/decisions/) for ADRs.
