import { create } from "zustand";
import type { CustomItem, Design, FurnitureInstance, Vec2, Vec3 } from "../persistence/schema";
import { DEFAULT_DESIGN } from "../persistence/schema";
import {
  getCatalogItem,
  registerCustomCatalogProvider,
  type CatalogItem,
} from "../catalog/catalog";
import { loadAutosave, readDesignFromHash, saveAutosave } from "../persistence/io";
import { clampToRoom } from "../scene/collision";
import { ensureCCW } from "../scene/polygon";

export type Tool = "select" | "measure" | "room";
export type Layout = "3d" | "2d" | "split";
export type TransformMode = "translate" | "rotate";

/** Per-device UI preferences — not part of the shared/saved Design. */
export interface ViewPrefs {
  showGrid: boolean;
  snapEnabled: boolean;
  helpOpen: boolean;
}

const HISTORY_LIMIT = 50;
const VIEWPREFS_KEY = "room-decorator:viewprefs:v1";

/** Cheap structural equality for design snapshots — fast enough for drag-end checks. */
function designsValueEqual(a: Design, b: Design): boolean {
  if (a === b) return true;
  return JSON.stringify(a) === JSON.stringify(b);
}

function loadViewPrefs(): ViewPrefs {
  try {
    const raw = localStorage.getItem(VIEWPREFS_KEY);
    if (!raw) return { showGrid: true, snapEnabled: true, helpOpen: false };
    const obj = JSON.parse(raw) as Partial<ViewPrefs>;
    return {
      showGrid: obj.showGrid ?? true,
      snapEnabled: obj.snapEnabled ?? true,
      helpOpen: false,
    };
  } catch {
    return { showGrid: true, snapEnabled: true, helpOpen: false };
  }
}

function saveViewPrefs(v: ViewPrefs) {
  try {
    localStorage.setItem(
      VIEWPREFS_KEY,
      JSON.stringify({ showGrid: v.showGrid, snapEnabled: v.snapEnabled }),
    );
  } catch {
    /* ignore */
  }
}

interface DesignState {
  // --- design ---
  design: Design;
  past: Design[];
  future: Design[];

  // --- ui ---
  selectedId: string | null;
  tool: Tool;
  layout: Layout;
  transformMode: TransformMode;
  units: "m" | "ft";
  pendingMeasurePoint: Vec3 | null;
  collidingIds: Set<string>;
  viewPrefs: ViewPrefs;

  // --- design actions (history-tracked) ---
  setRoomFloor: (floor: Vec2[]) => void;
  setRoomHeight: (h: number) => void;
  setRoomVertex: (index: number, pos: Vec2) => void;
  /** Like setRoomVertex but does NOT push to history — for use during drags. */
  setRoomVertexLive: (index: number, pos: Vec2) => void;
  addCustomItem: (item: Omit<CustomItem, "id">) => string;
  removeCustomItem: (id: string) => void;
  addFurniture: (catalogId: string) => string;
  duplicateFurniture: (id: string) => string | null;
  removeFurniture: (id: string) => void;
  updateFurniture: (id: string, patch: Partial<Omit<FurnitureInstance, "id">>) => void;
  /** Like updateFurniture but does NOT push to history — for use during drags. */
  updateFurnitureLive: (id: string, patch: Partial<Omit<FurnitureInstance, "id">>) => void;
  /** Pushes a previously-captured design snapshot onto the undo stack. */
  pushHistorySnapshot: (snapshot: Design) => void;
  addRuler: (a: Vec3, b: Vec3) => void;
  removeRuler: (id: string) => void;
  clearRulers: () => void;
  loadDesign: (d: Design) => void;
  resetDesign: () => void;
  undo: () => void;
  redo: () => void;

  // --- ui actions ---
  select: (id: string | null) => void;
  setTool: (t: Tool) => void;
  setLayout: (l: Layout) => void;
  setTransformMode: (m: TransformMode) => void;
  setUnits: (u: "m" | "ft") => void;
  addMeasurePoint: (p: Vec3) => void;
  setCollidingIds: (ids: Set<string>) => void;
  toggleGrid: () => void;
  toggleSnap: () => void;
  setHelpOpen: (b: boolean) => void;
}

function initialDesign(): Design {
  return readDesignFromHash() ?? loadAutosave() ?? DEFAULT_DESIGN;
}

let nextIdCounter = 0;
function nextId(prefix = "f"): string {
  nextIdCounter += 1;
  return `${prefix}${Date.now().toString(36)}${nextIdCounter}`;
}

export const useDesignStore = create<DesignState>((set, get) => {
  /** Helper: push current design onto past (cap), clear future, then run mutator. */
  const commit = (mutator: (d: Design) => Design) =>
    set((s) => {
      const past = [...s.past, s.design];
      if (past.length > HISTORY_LIMIT) past.shift();
      return { design: mutator(s.design), past, future: [] };
    });

  return {
    design: initialDesign(),
    past: [],
    future: [],
    selectedId: null,
    tool: "select",
    layout: "split",
    transformMode: "translate",
    units: "m",
    pendingMeasurePoint: null,
    collidingIds: new Set(),
    viewPrefs: loadViewPrefs(),

    setRoomFloor: (floor) =>
      commit((d) => ({
        ...d,
        room: { ...d.room, floor: ensureCCW(floor) },
      })),
    setRoomHeight: (h) =>
      commit((d) => ({
        ...d,
        room: { ...d.room, height: Math.max(1, h) },
      })),
    setRoomVertex: (index, pos) =>
      commit((d) => {
        const next = d.room.floor.map((v, i) => (i === index ? pos : v)) as Vec2[];
        return { ...d, room: { ...d.room, floor: ensureCCW(next) } };
      }),
    setRoomVertexLive: (index, pos) =>
      set((s) => {
        const next = s.design.room.floor.map((v, i) => (i === index ? pos : v)) as Vec2[];
        return {
          design: { ...s.design, room: { ...s.design.room, floor: next } },
        };
      }),

    addCustomItem: (item) => {
      const id = nextId("c");
      commit((d) => ({
        ...d,
        customCatalog: [...d.customCatalog, { ...item, id }],
      }));
      return id;
    },
    removeCustomItem: (id) => {
      commit((d) => ({
        ...d,
        customCatalog: d.customCatalog.filter((c) => c.id !== id),
        // Also remove any placed instances of this custom item.
        furniture: d.furniture.filter((f) => f.catalogId !== id),
      }));
    },

    addFurniture: (catalogId) => {
      const item = getCatalogItem(catalogId);
      if (!item) return "";
      const id = nextId();
      const y = item.size[1] / 2;
      const newInstance: FurnitureInstance = {
        id,
        catalogId,
        position: [0, y, 0],
        rotationY: 0,
      };
      commit((d) => ({ ...d, furniture: [...d.furniture, newInstance] }));
      set({ selectedId: id });
      return id;
    },

    duplicateFurniture: (id) => {
      const state = get();
      const src = state.design.furniture.find((f) => f.id === id);
      if (!src) return null;
      const newId = nextId();
      const offset: Vec3 = [src.position[0] + 0.3, src.position[1], src.position[2] + 0.3];
      const clamped = clampToRoom(offset, src, state.design.room.floor);
      const clone: FurnitureInstance = { ...src, id: newId, position: clamped };
      commit((d) => ({ ...d, furniture: [...d.furniture, clone] }));
      set({ selectedId: newId });
      return newId;
    },

    removeFurniture: (id) => {
      commit((d) => ({ ...d, furniture: d.furniture.filter((f) => f.id !== id) }));
      set((s) => ({ selectedId: s.selectedId === id ? null : s.selectedId }));
    },

    updateFurniture: (id, patch) =>
      commit((d) => ({
        ...d,
        furniture: d.furniture.map((f) => (f.id === id ? { ...f, ...patch } : f)),
      })),

    /** Like updateFurniture but does NOT push to history — for use during drags. */
    updateFurnitureLive: (id, patch) =>
      set((s) => ({
        design: {
          ...s.design,
          furniture: s.design.furniture.map((f) =>
            f.id === id ? { ...f, ...patch } : f,
          ),
        },
      })),

    /** Pushes a previously-captured design snapshot onto the undo stack. */
    pushHistorySnapshot: (snapshot) =>
      set((s) => {
        if (snapshot === s.design) return s;
        // Value equality check to prevent no-op drags (mousedown+mouseup with no
        // motion still produces a fresh design ref via updateFurnitureLive).
        if (designsValueEqual(snapshot, s.design)) return s;
        const past = [...s.past, snapshot];
        if (past.length > HISTORY_LIMIT) past.shift();
        return { past, future: [] };
      }),

    addRuler: (a, b) =>
      commit((d) => ({
        ...d,
        rulers: [...d.rulers, { id: nextId("r"), a, b }],
      })),

    removeRuler: (id) =>
      commit((d) => ({ ...d, rulers: d.rulers.filter((r) => r.id !== id) })),

    clearRulers: () => {
      commit((d) => ({ ...d, rulers: [] }));
      set({ pendingMeasurePoint: null });
    },

    loadDesign: (d) =>
      set({
        design: d,
        past: [],
        future: [],
        selectedId: null,
        pendingMeasurePoint: null,
      }),
    resetDesign: () =>
      set({
        design: DEFAULT_DESIGN,
        past: [],
        future: [],
        selectedId: null,
        pendingMeasurePoint: null,
      }),

    undo: () =>
      set((s) => {
        if (s.past.length === 0) return s;
        const prev = s.past[s.past.length - 1];
        return {
          design: prev,
          past: s.past.slice(0, -1),
          future: [s.design, ...s.future],
        };
      }),

    redo: () =>
      set((s) => {
        if (s.future.length === 0) return s;
        const next = s.future[0];
        return {
          design: next,
          past: [...s.past, s.design],
          future: s.future.slice(1),
        };
      }),

    select: (id) => set({ selectedId: id }),
    setTool: (t) => set({ tool: t, pendingMeasurePoint: null }),
    setLayout: (l) => set({ layout: l }),
    setTransformMode: (m) => set({ transformMode: m }),
    setUnits: (u) => set({ units: u }),
    addMeasurePoint: (p) => {
      const pending = get().pendingMeasurePoint;
      if (pending) {
        get().addRuler(pending, p);
        set({ pendingMeasurePoint: null });
      } else {
        set({ pendingMeasurePoint: p });
      }
    },
    setCollidingIds: (ids) => set({ collidingIds: ids }),
    toggleGrid: () =>
      set((s) => {
        const next = { ...s.viewPrefs, showGrid: !s.viewPrefs.showGrid };
        saveViewPrefs(next);
        return { viewPrefs: next };
      }),
    toggleSnap: () =>
      set((s) => {
        const next = { ...s.viewPrefs, snapEnabled: !s.viewPrefs.snapEnabled };
        saveViewPrefs(next);
        return { viewPrefs: next };
      }),
    setHelpOpen: (b) =>
      set((s) => ({ viewPrefs: { ...s.viewPrefs, helpOpen: b } })),
  };
});

// --- Custom catalog provider: lets catalog.ts resolve user-defined items
// without creating a circular import.
registerCustomCatalogProvider((): CatalogItem[] =>
  useDesignStore.getState().design.customCatalog.map((c) => ({
    id: c.id,
    name: c.name,
    size: c.size,
    color: c.color,
    model: "box",
    custom: true,
  })),
);

// --- Autosave subscription (debounced via microtask) ---
let autosaveScheduled = false;
useDesignStore.subscribe((state, prev) => {
  if (state.design === prev.design) return;
  if (autosaveScheduled) return;
  autosaveScheduled = true;
  queueMicrotask(() => {
    autosaveScheduled = false;
    saveAutosave(useDesignStore.getState().design);
  });
});
