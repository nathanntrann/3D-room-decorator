import type { Vec2 } from "../persistence/schema";

/**
 * Axis-aligned floor polygons.
 *
 * Constraints (enforced by the room editor, not the schema):
 *   - All edges are either horizontal or vertical (axis-aligned).
 *   - Vertices listed in CCW order (so signed area is positive).
 *   - No self-intersections.
 *
 * This keeps wall/snap math the same as rect-based rooms while allowing L,
 * T, U, and similar floor plans.
 */

export interface AABB2 {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function floorAABB(floor: Vec2[]): AABB2 {
  let minX = Infinity,
    maxX = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity;
  for (const [x, z] of floor) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return { minX, maxX, minZ, maxZ };
}

/** Floor bbox size [width(x), depth(z)] in meters. */
export function floorSizeXZ(floor: Vec2[]): [number, number] {
  const b = floorAABB(floor);
  return [b.maxX - b.minX, b.maxZ - b.minZ];
}

/** Signed area (positive for CCW). */
export function polygonSignedArea(poly: Vec2[]): number {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, z1] = poly[i];
    const [x2, z2] = poly[(i + 1) % poly.length];
    s += x1 * z2 - x2 * z1;
  }
  return s / 2;
}

export function polygonArea(poly: Vec2[]): number {
  return Math.abs(polygonSignedArea(poly));
}

/** Ensure CCW vertex order. Returns a fresh array if it had to be reversed. */
export function ensureCCW(poly: Vec2[]): Vec2[] {
  return polygonSignedArea(poly) >= 0 ? poly : [...poly].reverse();
}

/** Point-in-polygon (ray cast). Edge cases (on edge) treated as inside. */
export function pointInPolygon(x: number, z: number, poly: Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    const intersect =
      zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Axis-aligned rectangle (size×size) at center (cx, cz) fully inside polygon? */
export function rectInsidePolygon(
  cx: number,
  cz: number,
  halfW: number,
  halfD: number,
  poly: Vec2[],
): boolean {
  // All 4 corners inside. Since our polygons are axis-aligned, if all 4 corners
  // are inside the polygon, the whole rectangle is too (no edges of an axis-
  // aligned polygon cross diagonally between corners). Nudge each corner
  // slightly toward the center to make boundary-on-edge cases count as inside.
  const eps = 1e-6;
  const ix = halfW - eps;
  const iz = halfD - eps;
  return (
    pointInPolygon(cx - ix, cz - iz, poly) &&
    pointInPolygon(cx + ix, cz - iz, poly) &&
    pointInPolygon(cx + ix, cz + iz, poly) &&
    pointInPolygon(cx - ix, cz + iz, poly)
  );
}

/**
 * Clamp an AA rectangle's center so the rectangle stays inside the polygon.
 * Falls back to nearest valid spot via short bbox-shrink search.
 */
export function clampRectInsidePolygon(
  cx: number,
  cz: number,
  halfW: number,
  halfD: number,
  poly: Vec2[],
): [number, number] {
  const b = floorAABB(poly);
  // Quick bbox clamp first.
  const x = Math.max(b.minX + halfW, Math.min(b.maxX - halfW, cx));
  const z = Math.max(b.minZ + halfD, Math.min(b.maxZ - halfD, cz));
  if (rectInsidePolygon(x, z, halfW, halfD, poly)) return [x, z];

  // Search a small grid around the target for a valid spot.
  const step = 0.05;
  const range = 2; // up to 2m in each direction
  let best: [number, number] | null = null;
  let bestD = Infinity;
  for (let dz = -range; dz <= range; dz += step) {
    for (let dx = -range; dx <= range; dx += step) {
      const tx = x + dx;
      const tz = z + dz;
      if (rectInsidePolygon(tx, tz, halfW, halfD, poly)) {
        const d = dx * dx + dz * dz;
        if (d < bestD) {
          bestD = d;
          best = [tx, tz];
        }
      }
    }
  }
  return best ?? [x, z];
}

/** Polygon edges as line segments [(a, b), ...] (closed loop). */
export function polygonEdges(poly: Vec2[]): Array<[Vec2, Vec2]> {
  const edges: Array<[Vec2, Vec2]> = [];
  for (let i = 0; i < poly.length; i++) {
    edges.push([poly[i], poly[(i + 1) % poly.length]]);
  }
  return edges;
}
