import type { FurnitureInstance } from "../persistence/schema";
import { resolveInstance } from "../catalog/catalog";

/** Test if a world-space (x, z) point is inside a furniture's rotated footprint. */
export function pointInFurniture(
  x: number,
  z: number,
  f: FurnitureInstance,
): boolean {
  const item = resolveInstance(f);
  if (!item) return false;
  const [w, , d] = item.size;
  // Translate point into furniture-local frame, then rotate by -rotationY.
  const dx = x - f.position[0];
  const dz = z - f.position[2];
  const c = Math.cos(-f.rotationY);
  const s = Math.sin(-f.rotationY);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  return Math.abs(lx) <= w / 2 && Math.abs(lz) <= d / 2;
}

/**
 * Topmost (last) furniture under a world-space (x, z) point, or null. Iterates
 * in reverse so visually-on-top items (drawn last) get hit first.
 */
export function pickFurniture(
  x: number,
  z: number,
  furniture: FurnitureInstance[],
): FurnitureInstance | null {
  for (let i = furniture.length - 1; i >= 0; i--) {
    if (pointInFurniture(x, z, furniture[i])) return furniture[i];
  }
  return null;
}
