import type { Design, FurnitureInstance, Ruler, Vec2, Vec3 } from "../persistence/schema";
import { resolveInstance } from "../catalog/catalog";
import { distance, formatLength } from "../measure/units";

/**
 * 2D top-down view: world X → screen X, world Z → screen Y.
 * `scale` is pixels per meter. The world origin is mapped to (panX, panY).
 */
export interface Camera2D {
  panX: number;
  panY: number;
  scale: number;
}

export function worldToScreen(
  wx: number,
  wz: number,
  cam: Camera2D,
): [number, number] {
  return [wx * cam.scale + cam.panX, wz * cam.scale + cam.panY];
}

export function screenToWorld(
  sx: number,
  sy: number,
  cam: Camera2D,
): [number, number] {
  return [(sx - cam.panX) / cam.scale, (sy - cam.panY) / cam.scale];
}

export function clear(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = "#161616";
  ctx.fillRect(0, 0, w, h);
}

export function drawGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cam: Camera2D,
): void {
  // 1 m primary grid; 0.5 m secondary if zoomed in enough.
  const step1 = 1;
  const step2 = 0.5;

  const drawStep = (step: number, color: string) => {
    if (step * cam.scale < 8) return; // too dense, skip
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    // Find first grid line >= screen left edge.
    const [wxMin] = screenToWorld(0, 0, cam);
    const [wxMax] = screenToWorld(w, 0, cam);
    const [, wzMin] = screenToWorld(0, 0, cam);
    const [, wzMax] = screenToWorld(0, h, cam);
    const xStart = Math.ceil(wxMin / step) * step;
    const zStart = Math.ceil(wzMin / step) * step;
    for (let x = xStart; x <= wxMax; x += step) {
      const sx = Math.round(x * cam.scale + cam.panX) + 0.5;
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, h);
    }
    for (let z = zStart; z <= wzMax; z += step) {
      const sy = Math.round(z * cam.scale + cam.panY) + 0.5;
      ctx.moveTo(0, sy);
      ctx.lineTo(w, sy);
    }
    ctx.stroke();
  };

  drawStep(step2, "#222");
  drawStep(step1, "#2e2e2e");
}

export function drawRoom(
  ctx: CanvasRenderingContext2D,
  floor: Vec2[],
  cam: Camera2D,
): void {
  if (floor.length < 3) return;
  ctx.beginPath();
  const [fx, fz] = worldToScreen(floor[0][0], floor[0][1], cam);
  ctx.moveTo(fx, fz);
  for (let i = 1; i < floor.length; i++) {
    const [px, pz] = worldToScreen(floor[i][0], floor[i][1], cam);
    ctx.lineTo(px, pz);
  }
  ctx.closePath();
  ctx.fillStyle = "#1f1f1f";
  ctx.fill();
  ctx.strokeStyle = "#888";
  ctx.lineWidth = 3;
  ctx.stroke();
}

export function drawRoomVertices(
  ctx: CanvasRenderingContext2D,
  floor: Vec2[],
  cam: Camera2D,
): void {
  ctx.fillStyle = "#f7a52d";
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 1;
  for (const [x, z] of floor) {
    const [sx, sy] = worldToScreen(x, z, cam);
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

export function drawFurniturePiece(
  ctx: CanvasRenderingContext2D,
  f: FurnitureInstance,
  cam: Camera2D,
  opts: { selected: boolean; colliding: boolean },
): void {
  const item = resolveInstance(f);
  if (!item) return;
  const [w, , d] = item.size;
  const [sx, sy] = worldToScreen(f.position[0], f.position[2], cam);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(f.rotationY);
  const wPx = w * cam.scale;
  const dPx = d * cam.scale;
  ctx.fillStyle = item.color;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(-wPx / 2, -dPx / 2, wPx, dPx);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = opts.colliding ? "#ff4444" : opts.selected ? "#f7a52d" : "#000";
  ctx.lineWidth = opts.selected || opts.colliding ? 2 : 1;
  ctx.strokeRect(-wPx / 2, -dPx / 2, wPx, dPx);
  // Front-edge tick (helps orient rotation): short line along +X local axis.
  ctx.strokeStyle = opts.selected ? "#f7a52d" : "#666";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(wPx / 2, 0);
  ctx.stroke();
  ctx.restore();

  // Label (screen-space, after restore so it's upright).
  if (wPx > 40) {
    ctx.fillStyle = "#eee";
    ctx.font = "11px -apple-system, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(item.name, sx, sy);
  }
}

export function drawRotationHandle(
  ctx: CanvasRenderingContext2D,
  f: FurnitureInstance,
  cam: Camera2D,
): { sx: number; sy: number; r: number } {
  // Place the handle 24 px in screen space "above" the piece (along -local-Z).
  const item = resolveInstance(f);
  const half = item ? item.size[2] / 2 : 0.4;
  const handleOffsetWorld = half + 24 / cam.scale;
  const hx = f.position[0] + Math.sin(f.rotationY) * handleOffsetWorld;
  const hz = f.position[2] - Math.cos(f.rotationY) * handleOffsetWorld;
  const [sx, sy] = worldToScreen(hx, hz, cam);
  // Tether
  const [px, py] = worldToScreen(f.position[0], f.position[2], cam);
  ctx.strokeStyle = "#f7a52d";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(sx, sy);
  ctx.stroke();
  // Handle
  ctx.fillStyle = "#f7a52d";
  ctx.beginPath();
  ctx.arc(sx, sy, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 1;
  ctx.stroke();
  return { sx, sy, r: 8 };
}

export function drawRulers(
  ctx: CanvasRenderingContext2D,
  rulers: Ruler[],
  pending: Vec3 | null,
  units: "m" | "ft",
  cam: Camera2D,
): void {
  ctx.strokeStyle = "#f7a52d";
  ctx.fillStyle = "#f7a52d";
  ctx.lineWidth = 2;
  ctx.font = "12px -apple-system, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const r of rulers) {
    const [ax, ay] = worldToScreen(r.a[0], r.a[2], cam);
    const [bx, by] = worldToScreen(r.b[0], r.b[2], cam);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ax, ay, 3, 0, Math.PI * 2);
    ctx.arc(bx, by, 3, 0, Math.PI * 2);
    ctx.fill();
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    const label = formatLength(distance(r.a, r.b), units);
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = "rgba(20,20,20,0.85)";
    ctx.fillRect(mx - tw / 2 - 4, my - 9, tw + 8, 18);
    ctx.fillStyle = "#f7a52d";
    ctx.fillText(label, mx, my);
  }
  if (pending) {
    const [px, py] = worldToScreen(pending[0], pending[2], cam);
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawScaleBar(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  units: "m" | "ft",
  cam: Camera2D,
): void {
  // Pick a "nice" length: 0.5, 1, 2, 5 m depending on zoom.
  const targetPx = 100;
  const candidates = [0.1, 0.2, 0.5, 1, 2, 5, 10];
  let best = candidates[0];
  for (const c of candidates) {
    if (Math.abs(c * cam.scale - targetPx) < Math.abs(best * cam.scale - targetPx)) {
      best = c;
    }
  }
  const px = best * cam.scale;
  const x = w - 20 - px;
  const y = h - 20;
  ctx.strokeStyle = "#ccc";
  ctx.fillStyle = "#ccc";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + px, y);
  ctx.moveTo(x, y - 4);
  ctx.lineTo(x, y + 4);
  ctx.moveTo(x + px, y - 4);
  ctx.lineTo(x + px, y + 4);
  ctx.stroke();
  ctx.font = "11px -apple-system, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.fillText(formatLength(best, units), x + px / 2, y - 6);
}

export function drawAll(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  design: Design,
  cam: Camera2D,
  opts: {
    selectedId: string | null;
    collidingIds: Set<string>;
    pending: Vec3 | null;
    units: "m" | "ft";
    showGrid: boolean;
    showRoomVertices?: boolean;
  },
): { rotationHandle: { sx: number; sy: number; r: number; id: string } | null } {
  const { selectedId, collidingIds, pending, units, showGrid, showRoomVertices } = opts;
  clear(ctx, w, h);
  if (showGrid) drawGrid(ctx, w, h, cam);
  drawRoom(ctx, design.room.floor, cam);
  for (const f of design.furniture) {
    drawFurniturePiece(ctx, f, cam, {
      selected: f.id === selectedId,
      colliding: collidingIds.has(f.id),
    });
  }
  if (showRoomVertices) drawRoomVertices(ctx, design.room.floor, cam);
  drawRulers(ctx, design.rulers, pending, units, cam);
  drawScaleBar(ctx, w, h, units, cam);
  let rotationHandle: { sx: number; sy: number; r: number; id: string } | null = null;
  if (selectedId) {
    const sel = design.furniture.find((f) => f.id === selectedId);
    if (sel) {
      const hr = drawRotationHandle(ctx, sel, cam);
      rotationHandle = { ...hr, id: sel.id };
    }
  }
  return { rotationHandle };
}
