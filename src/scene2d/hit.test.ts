import { describe, it, expect } from "vitest";
import { pointInFurniture, pickFurniture } from "./hit";
import type { FurnitureInstance } from "../persistence/schema";

// sofa from catalog is [2, 0.85, 0.9]
const sofa = (
  overrides: Partial<FurnitureInstance> = {},
): FurnitureInstance => ({
  id: "a",
  catalogId: "sofa",
  position: [0, 0.425, 0],
  rotationY: 0,
  ...overrides,
});

describe("pointInFurniture", () => {
  it("hits the center", () => {
    expect(pointInFurniture(0, 0, sofa())).toBe(true);
  });

  it("hits inside the unrotated footprint", () => {
    expect(pointInFurniture(0.9, 0.4, sofa())).toBe(true);
  });

  it("misses outside the unrotated footprint", () => {
    expect(pointInFurniture(1.1, 0, sofa())).toBe(false);
    expect(pointInFurniture(0, 0.6, sofa())).toBe(false);
  });

  it("respects rotation by π/2 (swaps extents)", () => {
    const rotated = sofa({ rotationY: Math.PI / 2 });
    // Now the long axis (2m) runs along z; a point at (0.4, 0.9) should hit.
    expect(pointInFurniture(0.4, 0.9, rotated)).toBe(true);
    // And a point that was inside the unrotated should now miss.
    expect(pointInFurniture(0.9, 0, rotated)).toBe(false);
  });

  it("respects translated position", () => {
    const moved = sofa({ position: [3, 0.425, 1] });
    expect(pointInFurniture(3, 1, moved)).toBe(true);
    expect(pointInFurniture(0, 0, moved)).toBe(false);
  });
});

describe("pickFurniture", () => {
  it("returns null on empty hit", () => {
    expect(pickFurniture(10, 10, [sofa()])).toBeNull();
  });

  it("returns topmost (last) when stacked", () => {
    const list = [sofa({ id: "bottom" }), sofa({ id: "top" })];
    expect(pickFurniture(0, 0, list)?.id).toBe("top");
  });
});
