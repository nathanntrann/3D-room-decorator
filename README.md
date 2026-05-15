# 3D Room Decorator

A browser-based 3D room decoration app for measuring, moving, and placing furniture.
Built with **React + React Three Fiber + Three.js + TypeScript**.

## Quickstart

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## Features (v1)

- Procedural room with adjustable width / height / depth
- Furniture catalog (primitive placeholders): sofa, chair, table, bed, bookshelf, etc.
- Click-to-add → drag with translate gizmo → rotate / delete from the inspector
- Wall-clamp + snap-to-wall + collision highlighting (red outline)
- Two-click measurement tool with on-canvas distance label
- Auto-clearance: distance from selected piece to each wall
- Units toggle (meters / feet-inches)
- Save / Load `.json` design files
- Share-by-link (design encoded in the URL hash — no backend required)
- localStorage autosave

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Production bundle in `dist/` |
| `npm run preview` | Serve the built bundle |
| `npm run typecheck` | TypeScript only, no emit |
| `npm run lint` | ESLint |
| `npm run test` | Vitest unit tests |

## Project structure

```
src/
  catalog/     Furniture metadata
  controls/    TransformGizmo
  measure/     Units + math helpers
  persistence/ Zod schema + save / load / share
  scene/       R3F components (Room, Furniture, SceneRoot, MeasureOverlay, collision)
  state/       Zustand store (designStore)
  ui/          DOM panels (CatalogPanel, InspectorPanel, Toolbar)
  App.tsx
  main.tsx
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for a deeper dive, [PATTERNS.md](PATTERNS.md) for
patterns we adopted, and [CLAUDE.md](CLAUDE.md) if you're an AI assistant working on
this repo.

## Out of scope (v1)

- AR / camera passthrough
- Real-time multi-user collaboration (only share-by-link)
- Custom GLB uploads
- A backend (everything runs in the browser)

## License

Not published yet — TBD.
