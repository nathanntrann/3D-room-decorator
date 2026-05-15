import { describe, expect, it } from "vitest";
import { clampToRoom, findCollisions, snapToWalls } from "./collision";
import type { FurnitureInstance, Vec2 } from "../persistence/schema";

const sofa = (overrides: Partial<FurnitureInstance> = {}): FurnitureInstance => ({
  id: "a",
  catalogId: "sofa", // 2.0 × 0.85 × 0.9
  position: [0, 0.425, 0],
  rotationY: 0,
  ...overrides,
});

// 5×4 rectangle floor (centered at origin), matching the previous default room.
const FLOOR_5x4: Vec2[] = [
  [-2.5, -2],
  [2.5, -2],
  [2.5, 2],
  [-2.5, 2],
];

describe("collision", () => {
  it("clamps furniture inside the room", () => {
    const clamped = clampToRoom([10, 0.425, 0], sofa(), FLOOR_5x4);
    expect(clamped[0]).toBeCloseTo(5 / 2 - 2 / 2);
  });

  it("snaps to nearest wall when close", () => {
    const snapped = snapToWalls([1.45, 0.425, 0], sofa(), FLOOR_5x4);
    expect(snapped[0]).toBeCloseTo(2.5 - 1);
  });

  it("does not snap when far from walls", () => {
    const snapped = snapToWalls([0, 0.425, 0], sofa(), FLOOR_5x4);
    expect(snapped[0]).toBe(0);
  });

  it("detects overlapping footprints", () => {
    const a = sofa({ id: "a", position: [0, 0.425, 0] });
    const b = sofa({ id: "b", position: [0.5, 0.425, 0] });
    expect(findCollisions(a, [a, b])).toContain("b");
  });

  it("ignores non-overlapping pieces", () => {
    const a = sofa({ id: "a", position: [0, 0.425, 0] });
    const b = sofa({ id: "b", position: [3, 0.425, 0] });
    expect(findCollisions(a, [a, b])).toEqual([]);
  });
});
