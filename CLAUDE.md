# CLAUDE.md — Operating manual for AI assistants

If you are an AI assistant (Claude, Copilot, Cursor, etc.) working on this repo,
**read this file first**, then [HANDOFF.md](HANDOFF.md), then
[ARCHITECTURE.md](ARCHITECTURE.md), then [PATTERNS.md](PATTERNS.md).

## Project

Browser-based 3D room decorator. The user defines a room, places furniture,
measures distances, and shares a link to the design. No backend.

## Tech stack (do not change without an ADR)

- Vite + React 18 + TypeScript (strict)
- React Three Fiber + @react-three/drei for 3D
- Three.js (peer of R3F)
- Zustand for global state
- Zod for the persistence schema
- Vitest for tests
- ESLint (typescript-eslint, react-hooks)

## Conventions

- All units are **meters** in code. Only the display layer (Inspector,
  MeasureOverlay) converts to feet/inches via [src/measure/units.ts](src/measure/units.ts).
- Furniture `y` is always `size.y / 2` (resting on the floor at `y = 0`). Clamp it
  in the gizmo handler — never let the user fight gravity.
- `Vec3` is `[x, y, z]` (a tuple, not `THREE.Vector3`). The Zod schema in
  [src/persistence/schema.ts](src/persistence/schema.ts) is the source of truth.
- Bump `SCHEMA_VERSION` for any breaking schema change and write a migrator before
  merging.
- R3F components live under `src/scene/` and `src/controls/`. Plain DOM panels
  live under `src/ui/`. Don't mix.
- Furniture meshes use the name `furniture:<id>` so the transform gizmo can find
  them by id.
- Keep the store flat. If state grows, split by slice — don't nest deeply.

## Do not

- Add new runtime dependencies casually. Each new dep needs an ADR.
- Reach for a backend. The brief is "no backend." If we ever need one, write an ADR.
- Add features that weren't requested (logging frameworks, telemetry, i18n, etc.).
- Generate massive 3D asset libraries. Stick to primitives plus a handful of
  curated GLBs.
- Refactor working code for style reasons.
- Add comments or docstrings to code you didn't change.

## Commands

```bash
npm run typecheck   # before declaring done
npm run lint        # before declaring done
npm run test        # before declaring done
npm run build       # smoke-test production bundle
```

## Workflow per session

1. Read [HANDOFF.md](HANDOFF.md) for current status.
2. Read the relevant `docs/decisions/*.md` for context.
3. Make changes.
4. Run typecheck + lint + test.
5. **Update [HANDOFF.md](HANDOFF.md)** with what changed, what's next, and any new
   open questions.
6. If you made a meaningful architectural choice, add a new ADR
   (`docs/decisions/NNNN-title.md`).
