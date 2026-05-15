# HANDOFF.md

> **Living status doc.** End every session by updating this file. Future Claude/Copilot
> sessions should read this immediately after [CLAUDE.md](CLAUDE.md).

## Current status — v0.3 polygon rooms + custom items

Schema v3 is live. Rooms are arbitrary axis-aligned polygons. Furniture renders as
stylized procedural models keyed off `CatalogItem.model`. Users can add custom box
items with their own dimensions and colors. All checks green.

### Done

- [x] Vite + React 18 + TS strict scaffold; ESLint, Vitest configured.
- [x] Zustand store with autosave subscription.
- [x] Zod schema (`SCHEMA_VERSION = 1`).
- [x] Procedural Room (floor + 4 walls, two walls semi-transparent for camera view).
- [x] Catalog of 8 primitive furniture pieces.
- [x] Click-to-add → translate gizmo (XZ plane only).
- [x] Wall clamp + 8 cm snap + AABB collision (red outlines on overlap).
- [x] Rotation Y (via Inspector input only — not gizmo).
- [x] Two-click measurement tool with on-canvas label.
- [x] Auto-clearance display in Inspector.
- [x] Units toggle (m / ft-in).
- [x] Save / Load `.json`, localStorage autosave, share-by-link via URL hash.
- [x] Keyboard: Delete to remove selection, Esc to deselect.
- [x] Unit tests: `units.test.ts`, `collision.test.ts`.
- [x] Support docs: README, CLAUDE, ARCHITECTURE, PATTERNS, ADRs 0001-0004.

### Verification status

After `npm install`, the following should pass:
```
npm run typecheck
npm run lint
npm run test
npm run build
```
**As of this commit, these have not been run yet** (no Node install attempted in the
scaffolding session). First session to pick this up should run them and fix any drift
in pinned dep versions.

### In progress

Nothing.

### Next up (suggested)

1. **Edge-click vertex insertion** in the Room tool so users can build more complex
   floor plans without typing in the Inspector.
2. **Delete-vertex** affordance (right-click handle, or shift-click).
3. **L-shape / U-shape presets** as one-click templates in the Inspector.
4. **Better wall transparency** — current heuristic occasionally hides the wrong wall
   in non-rectangular rooms. Real fix: raycast each wall to camera per frame.
5. **Bundle size** — 1.15 MB warning. Code-split Three/R3F vs UI.
6. **Rotation gizmo** — still no visual rotate handle in 3D.
7. **Curated GLB assets** (still optional).

### Known issues / risks

- The transform gizmo writes back into `obj.position` *inside* its `onObjectChange`
  callback. This works but is slightly fighting drei; if upgrades break it, consider
  using a controlled `position` prop on the furniture group and a deferred commit on
  `mouseUp`.
- Front/right walls are rendered semi-transparent for camera framing. This may look
  odd from certain angles; consider a "cull walls behind camera" approach if it
  becomes a problem.
- `findCollisions` is O(n²). Fine for ≤ ~50 pieces. Replace with a spatial hash if
  scenes grow.
- Share-link payloads grow with scene size. URL length limits vary by browser
  (~2 KB safe, ~32 KB max). If users hit this, add lz-string compression or move to
  a tiny backend (see notes in CLAUDE.md re: ADR requirement).

### Open questions for the user

- Confirm preferred deployment target (Vercel / Netlify / GitHub Pages) so we can wire
  CI later.
- Are curated GLB licenses acceptable, or stay 100% primitives for v1?

## How to update this file

When you finish a session:

1. Move "In progress" / "Next up" items to "Done" (or back to "Next up" with notes).
2. Add anything you discovered to "Known issues".
3. Add a new `### YYYY-MM-DD — <summary>` block at the **top** of a "Session log"
   section below if your changes warrant historical context. Keep it short.

## Session log

### 2025 — Phase A bug fixes + Phase B feature pass (polygon rooms, stylized models, custom items)

**Schema bumped to v3.** Big change: `Room` is now `{ floor: Vec2[]; height: number }`
instead of `{ size: Vec3 }`. Migrator in [src/persistence/io.ts](src/persistence/io.ts)
converts v2 → v3 (rectangle from `[w,h,d]`). `Design` now also carries
`customCatalog: CustomItem[]`.

**Phase A — bugs fixed:**
- `pushHistorySnapshot` now value-compares (JSON.stringify) before pushing, so
  drag-with-no-motion is a no-op. See [src/state/designStore.ts](src/state/designStore.ts).
- `snapToNeighbors` does a two-pass closest-per-axis search; no more stale-AABB
  second-axis bug. See [src/scene/collision.ts](src/scene/collision.ts).
- TransformGizmo clears `dragSnapshotRef` on `selectedId` change via useEffect cleanup.
- Keyboard handler in `App` bails when `document.activeElement instanceof HTMLButtonElement`
  (no Escape exception), and the toolbar now `preventDefault`s mouseDown to keep canvas focus.

**Phase B — new features:**
- `src/scene/polygon.ts` — polygon utilities (`pointInPolygon`, `rectInsidePolygon`,
  `clampRectInsidePolygon`, `floorAABB`, `floorSizeXZ`, `ensureCCW`, `polygonArea`).
  Note: `rectInsidePolygon` nudges corners 1e-6 toward center to count boundary hits
  as inside (otherwise ray-cast fails for axis-aligned edges). Polygons are assumed
  **axis-aligned** so the 4-corner-only check is sufficient.
- `src/scene/collision.ts` — `clampToRoom` and `snapToWalls` now operate on `floor: Vec2[]`.
- `src/catalog/catalog.ts` — `CatalogItem` gained `model: ModelKind` discriminator and
  optional `custom?: boolean`. Renamed array to `BUILTIN_CATALOG` (kept `CATALOG` alias).
  `registerCustomCatalogProvider(fn)` lets the store register its custom items without
  creating an import cycle.
- `src/scene/models.tsx` — kind-tagged stylized R3F models: `BoxModel`, `SofaModel`,
  `ArmchairModel`, `CoffeeTableModel`, `DiningTableModel`, `ChairModel`, `BedModel`
  (with two pillows + headboard), `BookshelfModel` (procedural HSL books), `TvStandModel`.
  `SelectionShell` draws an invisible bbox with `Edges`.
- `Furniture.tsx` dispatches on `item.model` via `modelFor()`.
- `Room.tsx` builds floor via `THREE.Shape` + `ShapeGeometry`; walls are per-edge
  boxes oriented along each polygon edge; transparency chosen by outward normal
  (camera-facing edges become semi-transparent).
- Inspector: rectangle rooms still show W/D inputs; non-rectangle rooms show a
  bbox readout and a vertex list (X/Z inputs) with a "Reset to rectangle" button.
  Height is a separate input. Clearance uses the floor AABB.
- New `Room` tool (key **E** or toolbar icon). In 2D view, drag any vertex; snaps
  to 0.1 m grid; single history entry per drag via `setRoomVertexLive` + commit on mouseUp.
- Catalog panel split into BUILTIN and CUSTOM sections with a `+` button; custom
  items live in `design.customCatalog` and ship with the share link. New
  `CustomItemDialog` collects name / W / D / H / color.

**Verified GREEN:** `typecheck`, `lint`, `test` (20/20), `build` (Vite OK, 1.15 MB bundle).

**Caveats / follow-ups:**
- Wall transparency is heuristic (sum of outward normal components > 0). For non-rect
  rooms certain camera angles may pick odd walls. Real solution would be raycast-based
  per-frame.
- The 0.1 m vertex snap is hard-coded; could become a setting.
- Polygon editor only supports moving existing vertices; no edge-click-to-insert or
  delete-vertex yet. Inspector vertex inputs can be used to add/remove indirectly.
- `clampRectInsidePolygon` fallback search is O((4m/0.05)²) = 6400 lookups per call;
  fine at our scale but could become hot for big custom layouts.

### Status snapshot

- Verified GREEN: typecheck, lint, test (20/20), build.
- Schema at v3.

## Previous sessions

### Scaffold session
_(see git log; first commit)_
