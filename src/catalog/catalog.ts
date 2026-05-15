// Catalog of available furniture. Each item has a `model.kind` discriminator
// that selects a stylized procedural mesh in src/scene/models/.

export type ModelKind =
  | "box"
  | "sofa"
  | "armchair"
  | "coffee-table"
  | "dining-table"
  | "chair"
  | "bed"
  | "bookshelf"
  | "tv-stand";

export interface CatalogItem {
  id: string;
  name: string;
  /** Default size in meters [width(x), height(y), depth(z)]. */
  size: [number, number, number];
  color: string;
  /** Which procedural model to render. Custom user items always use "box". */
  model: ModelKind;
  /** True for user-defined items (rendered as a colored box, dimensions editable). */
  custom?: boolean;
}

export const BUILTIN_CATALOG: CatalogItem[] = [
  { id: "sofa", name: "Sofa", size: [2.0, 0.85, 0.9], color: "#6b8e9e", model: "sofa" },
  { id: "armchair", name: "Armchair", size: [0.9, 0.85, 0.9], color: "#8e6b9e", model: "armchair" },
  { id: "coffee-table", name: "Coffee Table", size: [1.2, 0.45, 0.6], color: "#a07650", model: "coffee-table" },
  { id: "dining-table", name: "Dining Table", size: [1.6, 0.75, 0.9], color: "#8a5a3b", model: "dining-table" },
  { id: "chair", name: "Chair", size: [0.5, 0.9, 0.5], color: "#9e8e6b", model: "chair" },
  { id: "bed", name: "Bed (Queen)", size: [1.6, 0.55, 2.1], color: "#b5a890", model: "bed" },
  { id: "bookshelf", name: "Bookshelf", size: [0.9, 2.0, 0.35], color: "#5b3a22", model: "bookshelf" },
  { id: "tv-stand", name: "TV Stand", size: [1.6, 0.5, 0.4], color: "#3a3a3a", model: "tv-stand" },
];

/**
 * Registration hook for the design store: lets `getCatalogItem` resolve custom
 * items without creating a hard import cycle (store -> catalog -> store).
 */
let customProvider: () => CatalogItem[] = () => [];
export function registerCustomCatalogProvider(fn: () => CatalogItem[]): void {
  customProvider = fn;
}

export function getCatalogItem(id: string): CatalogItem | undefined {
  const builtin = BUILTIN_CATALOG.find((c) => c.id === id);
  if (builtin) return builtin;
  return customProvider().find((c) => c.id === id);
}

/** Resolved view of a furniture instance, with per-instance overrides applied. */
export interface ResolvedInstance {
  name: string;
  size: [number, number, number];
  color: string;
  model: ModelKind;
}

/**
 * Returns the effective size/color/name/model for a furniture instance,
 * applying any per-instance overrides on top of the catalog defaults.
 * Returns null if the catalog entry is missing.
 */
export function resolveInstance(inst: {
  catalogId: string;
  sizeOverride?: [number, number, number];
  colorOverride?: string;
}): ResolvedInstance | null {
  const item = getCatalogItem(inst.catalogId);
  if (!item) return null;
  return {
    name: item.name,
    size: inst.sizeOverride ?? item.size,
    color: inst.colorOverride ?? item.color,
    model: item.model,
  };
}

/** Re-exported for backward compatibility (CatalogPanel filters builtins separately now). */
export const CATALOG = BUILTIN_CATALOG;
