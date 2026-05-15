import type { FurnitureInstance, Vec2, Vec3 } from "../persistence/schema";
import { resolveInstance } from "../catalog/catalog";
import { clampRectInsidePolygon, floorAABB } from "./polygon";

/** Axis-aligned bounding box in world space (y ignored — we collide on the floor plane). */
export interface AABB2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * Compute the AABB on the XZ plane for a furniture instance.
 * Note: for rotated objects we use the *rotated* footprint (still axis-aligned in world
 * space) — accurate enough for v1 placement feedback.
 */
export function footprintAABB(f: FurnitureInstance): AABB2D | null {
  const item = resolveInstance(f);
  if (!item) return null;
  const [w, , d] = item.size;
  const c = Math.abs(Math.cos(f.rotationY));
  const s = Math.abs(Math.sin(f.rotationY));
  const halfW = (w * c + d * s) / 2;
  const halfD = (w * s + d * c) / 2;
  return {
    minX: f.position[0] - halfW,
    maxX: f.position[0] + halfW,
    minZ: f.position[2] - halfD,
    maxZ: f.position[2] + halfD,
  };
}

export function aabbOverlap(a: AABB2D, b: AABB2D): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

/** Clamp a furniture position so its footprint stays inside the (polygon) room. */
export function clampToRoom(
  position: Vec3,
  f: Pick<FurnitureInstance, "catalogId" | "rotationY"> & {
    sizeOverride?: [number, number, number];
  },
  floor: Vec2[],
): Vec3 {
  const item = resolveInstance(f);
  if (!item) return position;
  const [w, , d] = item.size;
  const c = Math.abs(Math.cos(f.rotationY));
  const s = Math.abs(Math.sin(f.rotationY));
  const halfW = (w * c + d * s) / 2;
  const halfD = (w * s + d * c) / 2;
  const [cx, cz] = clampRectInsidePolygon(position[0], position[2], halfW, halfD, floor);
  return [cx, position[1], cz];
}

/** Snap distance in meters: if a furniture edge is within this of a wall, snap it. */
const SNAP_DIST = 0.08;

export function snapToWalls(
  position: Vec3,
  f: Pick<FurnitureInstance, "catalogId" | "rotationY"> & {
    sizeOverride?: [number, number, number];
  },
  floor: Vec2[],
): Vec3 {
  const item = resolveInstance(f);
  if (!item) return position;
  const [w, , d] = item.size;
  const c = Math.abs(Math.cos(f.rotationY));
  const s = Math.abs(Math.sin(f.rotationY));
  const halfW = (w * c + d * s) / 2;
  const halfD = (w * s + d * c) / 2;
  // Use polygon bbox walls. For non-rect floors the polygon clamp still keeps
  // furniture legal; this snap only fires near the bbox edges (close enough for
  // most axis-aligned plans).
  const b = floorAABB(floor);

  // eslint-disable-next-line prefer-const
  let [x, y, z] = position;
  if (Math.abs(x - halfW - b.minX) < SNAP_DIST) x = b.minX + halfW;
  else if (Math.abs(x + halfW - b.maxX) < SNAP_DIST) x = b.maxX - halfW;
  if (Math.abs(z - halfD - b.minZ) < SNAP_DIST) z = b.minZ + halfD;
  else if (Math.abs(z + halfD - b.maxZ) < SNAP_DIST) z = b.maxZ - halfD;

  return [x, y, z];
}

/** Returns ids of any pieces this candidate would overlap. */
export function findCollisions(
  candidate: FurnitureInstance,
  others: FurnitureInstance[],
): string[] {
  const a = footprintAABB(candidate);
  if (!a) return [];
  const hits: string[] = [];
  for (const other of others) {
    if (other.id === candidate.id) continue;
    const b = footprintAABB(other);
    if (b && aabbOverlap(a, b)) hits.push(other.id);
  }
  return hits;
}

/**
 * Snap a candidate position to the edges of the SINGLE CLOSEST neighbor per axis
 * ("snap to fit"). Picking the closest per axis up-front avoids the stale-AABB
 * bug where snapping X would otherwise change the Z-overlap test for later
 * neighbors mid-loop.
 */
export function snapToNeighbors(
  position: Vec3,
  f: Pick<FurnitureInstance, "id" | "catalogId" | "rotationY"> & {
    sizeOverride?: [number, number, number];
  },
  others: FurnitureInstance[],
  threshold = SNAP_DIST,
): Vec3 {
  const candidate = footprintAABB({ ...f, position } as FurnitureInstance);
  if (!candidate) return position;
  const [origX, y, origZ] = position;
  const halfW = (candidate.maxX - candidate.minX) / 2;
  const halfD = (candidate.maxZ - candidate.minZ) / 2;

  let bestX: { dist: number; newX: number } | null = null;
  let bestZ: { dist: number; newZ: number } | null = null;

  for (const other of others) {
    if (other.id === f.id) continue;
    const b = footprintAABB(other);
    if (!b) continue;

    const zOverlap = candidate.minZ < b.maxZ && candidate.maxZ > b.minZ;
    if (zOverlap) {
      const dRight = Math.abs(candidate.maxX - b.minX);
      const dLeft = Math.abs(candidate.minX - b.maxX);
      if (dRight < threshold && (!bestX || dRight < bestX.dist)) {
        bestX = { dist: dRight, newX: b.minX - halfW };
      }
      if (dLeft < threshold && (!bestX || dLeft < bestX.dist)) {
        bestX = { dist: dLeft, newX: b.maxX + halfW };
      }
    }
    const xOverlap = candidate.minX < b.maxX && candidate.maxX > b.minX;
    if (xOverlap) {
      const dFront = Math.abs(candidate.maxZ - b.minZ);
      const dBack = Math.abs(candidate.minZ - b.maxZ);
      if (dFront < threshold && (!bestZ || dFront < bestZ.dist)) {
        bestZ = { dist: dFront, newZ: b.minZ - halfD };
      }
      if (dBack < threshold && (!bestZ || dBack < bestZ.dist)) {
        bestZ = { dist: dBack, newZ: b.maxZ + halfD };
      }
    }
  }

  return [bestX ? bestX.newX : origX, y, bestZ ? bestZ.newZ : origZ];
}
