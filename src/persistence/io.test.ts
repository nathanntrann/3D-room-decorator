import { describe, it, expect } from "vitest";
import { migrate, parseDesign } from "./io";
import { DEFAULT_DESIGN, SCHEMA_VERSION } from "./schema";

describe("migrate", () => {
  it("upgrades a v1 payload to current (adds rulers, converts room)", () => {
    const v1 = {
      version: 1,
      room: { size: [4, 2.5, 3] },
      furniture: [
        { id: "x", catalogId: "sofa", position: [0, 0.4, 0], rotationY: 0 },
      ],
    };
    const out = migrate(v1) as Record<string, unknown>;
    expect(out.version).toBe(SCHEMA_VERSION);
    expect(out.rulers).toEqual([]);
    expect(out.customCatalog).toEqual([]);
    const room = out.room as { floor: number[][]; height: number };
    expect(room.height).toBe(2.5);
    expect(room.floor).toHaveLength(4);
  });

  it("upgrades a v2 payload to v3 (rect room becomes polygon)", () => {
    const v2 = {
      version: 2,
      room: { size: [5, 2.7, 4] },
      furniture: [],
      rulers: [],
    };
    const out = migrate(v2) as Record<string, unknown>;
    expect(out.version).toBe(SCHEMA_VERSION);
    const room = out.room as { floor: number[][]; height: number };
    expect(room.height).toBe(2.7);
    expect(room.floor).toEqual([
      [-2.5, -2],
      [2.5, -2],
      [2.5, 2],
      [-2.5, 2],
    ]);
    expect(out.customCatalog).toEqual([]);
  });

  it("is a no-op on a current-version payload", () => {
    const cur = {
      version: SCHEMA_VERSION,
      room: { floor: [[-2.5, -2], [2.5, -2], [2.5, 2], [-2.5, 2]], height: 2.7 },
      furniture: [],
      rulers: [],
      customCatalog: [],
    };
    expect(migrate(cur)).toEqual(cur);
  });
});

describe("parseDesign", () => {
  it("accepts a v1 payload via migration", () => {
    const v1 = {
      version: 1,
      room: { size: [5, 2.7, 4] },
      furniture: [],
    };
    const d = parseDesign(v1);
    expect(d.version).toBe(SCHEMA_VERSION);
    expect(d.rulers).toEqual([]);
    expect(d.room.floor).toHaveLength(4);
  });

  it("falls back to DEFAULT_DESIGN on garbage", () => {
    expect(parseDesign({ nope: true })).toEqual(DEFAULT_DESIGN);
    expect(parseDesign(null)).toEqual(DEFAULT_DESIGN);
  });
});
