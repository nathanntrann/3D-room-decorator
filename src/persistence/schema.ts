import { z } from "zod";

/**
 * Wire-format schema for a saved design. Used for:
 *  - JSON save/load
 *  - URL-hash share links
 *  - localStorage autosave
 *
 * Bump SCHEMA_VERSION when making breaking changes; add a migrator in io.ts.
 *
 * v3: Room is now an extruded polygon (axis-aligned floor + height), and
 *     Design carries a customCatalog of user-defined items.
 */
export const SCHEMA_VERSION = 3;

export const Vec2Schema = z.tuple([z.number(), z.number()]);
export const Vec3Schema = z.tuple([z.number(), z.number(), z.number()]);

export const FurnitureInstanceSchema = z.object({
  id: z.string(),
  catalogId: z.string(),
  /** World position in meters [x, y, z]. y is typically size.y/2 (resting on floor). */
  position: Vec3Schema,
  /** Y-axis rotation in radians. v1: only yaw. */
  rotationY: z.number(),
  /** Optional [w,h,d] override of the catalog size (in meters). */
  sizeOverride: Vec3Schema.optional(),
  /** Optional CSS color override of the catalog color. */
  colorOverride: z.string().optional(),
});

/** Closed polygon floor as a list of [x, z] vertices in CCW order. Must have >= 3 verts. */
export const RoomSchema = z.object({
  floor: z.array(Vec2Schema).min(3),
  /** Ceiling height in meters. */
  height: z.number().positive(),
});

export const RulerSchema = z.object({
  id: z.string(),
  /** First endpoint in world space (meters). */
  a: Vec3Schema,
  /** Second endpoint in world space (meters). */
  b: Vec3Schema,
});

/** A user-defined catalog item. Always rendered as a stylized box. */
export const CustomItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** [width(x), height(y), depth(z)] in meters. */
  size: Vec3Schema,
  /** CSS color (hex). */
  color: z.string(),
});

export const DesignSchema = z.object({
  version: z.literal(SCHEMA_VERSION),
  room: RoomSchema,
  furniture: z.array(FurnitureInstanceSchema),
  rulers: z.array(RulerSchema),
  customCatalog: z.array(CustomItemSchema),
});

export type Vec2 = z.infer<typeof Vec2Schema>;
export type Vec3 = z.infer<typeof Vec3Schema>;
export type FurnitureInstance = z.infer<typeof FurnitureInstanceSchema>;
export type Room = z.infer<typeof RoomSchema>;
export type Ruler = z.infer<typeof RulerSchema>;
export type CustomItem = z.infer<typeof CustomItemSchema>;
export type Design = z.infer<typeof DesignSchema>;

/** Default 5m × 4m rectangular room, 2.7m ceiling (CCW from bottom-left). */
export const DEFAULT_DESIGN: Design = {
  version: SCHEMA_VERSION,
  room: {
    floor: [
      [-2.5, -2],
      [2.5, -2],
      [2.5, 2],
      [-2.5, 2],
    ],
    height: 2.7,
  },
  furniture: [],
  rulers: [],
  customCatalog: [],
};
