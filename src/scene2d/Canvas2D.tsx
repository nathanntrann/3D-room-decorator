import { useEffect, useRef, useState } from "react";
import { useDesignStore } from "../state/designStore";
import {
  clampToRoom,
  findCollisions,
  snapToNeighbors,
  snapToWalls,
} from "../scene/collision";
import type { Design, FurnitureInstance, Vec2, Vec3 } from "../persistence/schema";
import { resolveInstance } from "../catalog/catalog";
import { drawAll, screenToWorld, type Camera2D } from "./draw";
import { pickFurniture } from "./hit";
import { floorSizeXZ } from "../scene/polygon";

type DragMode =
  | { kind: "none" }
  | { kind: "pan"; startX: number; startY: number; startPanX: number; startPanY: number }
  | {
      kind: "move";
      id: string;
      grabDX: number;
      grabDZ: number;
      snapshot: Design;
    }
  | { kind: "rotate"; id: string; snapshot: Design }
  | { kind: "vertex"; index: number; snapshot: Design };

export function Canvas2D() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const camRef = useRef<Camera2D>({ panX: 0, panY: 0, scale: 60 });
  const dragRef = useRef<DragMode>({ kind: "none" });
  const handleRef = useRef<{ sx: number; sy: number; r: number; id: string } | null>(
    null,
  );
  const sizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const spaceHeldRef = useRef(false);
  const [, force] = useState(0);
  const [zoomDisplay, setZoomDisplay] = useState(60);

  const design = useDesignStore((s) => s.design);
  const selectedId = useDesignStore((s) => s.selectedId);
  const collidingIds = useDesignStore((s) => s.collidingIds);
  const pendingMeasurePoint = useDesignStore((s) => s.pendingMeasurePoint);
  const units = useDesignStore((s) => s.units);
  const tool = useDesignStore((s) => s.tool);
  const viewPrefs = useDesignStore((s) => s.viewPrefs);
  const select = useDesignStore((s) => s.select);
  const updateFurnitureLive = useDesignStore((s) => s.updateFurnitureLive);
  const pushHistorySnapshot = useDesignStore((s) => s.pushHistorySnapshot);
  const setCollidingIds = useDesignStore((s) => s.setCollidingIds);
  const addMeasurePoint = useDesignStore((s) => s.addMeasurePoint);

  // Resize + HiDPI handling.
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ro = new ResizeObserver(() => {
      const rect = wrap.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      sizeRef.current = { w: rect.width, h: rect.height };
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (camRef.current.panX === 0 && camRef.current.panY === 0) {
        camRef.current.panX = rect.width / 2;
        camRef.current.panY = rect.height / 2;
      }
      force((n) => n + 1);
    });
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  // Redraw on state change.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { w, h } = sizeRef.current;
    if (w === 0 || h === 0) return;
    const result = drawAll(ctx, w, h, design, camRef.current, {
      selectedId,
      collidingIds,
      pending: pendingMeasurePoint,
      units,
      showGrid: viewPrefs.showGrid,
      showRoomVertices: tool === "room",
    });
    handleRef.current = result.rotationHandle;
  }, [design, selectedId, collidingIds, pendingMeasurePoint, units, viewPrefs.showGrid, tool]);

  // Space key for pan modifier.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "Space" && !(e.target instanceof HTMLInputElement)) {
        spaceHeldRef.current = true;
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") spaceHeldRef.current = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { w, h } = sizeRef.current;
    const s = useDesignStore.getState();
    const result = drawAll(ctx, w, h, s.design, camRef.current, {
      selectedId: s.selectedId,
      collidingIds: s.collidingIds,
      pending: s.pendingMeasurePoint,
      units: s.units,
      showGrid: s.viewPrefs.showGrid,
      showRoomVertices: s.tool === "room",
    });
    handleRef.current = result.rotationHandle;
  };

  const getMousePos = (e: React.MouseEvent | MouseEvent): [number, number] => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  };

  const zoomAt = (mx: number, my: number, factor: number) => {
    const cam = camRef.current;
    const newScale = Math.max(10, Math.min(400, cam.scale * factor));
    const [wx, wz] = screenToWorld(mx, my, cam);
    cam.scale = newScale;
    cam.panX = mx - wx * cam.scale;
    cam.panY = my - wz * cam.scale;
    setZoomDisplay(Math.round(cam.scale));
    redraw();
  };

  const fitToRoom = () => {
    const { w, h } = sizeRef.current;
    const [rw, rd] = floorSizeXZ(useDesignStore.getState().design.room.floor);
    const pad = 40;
    const sx = (w - pad * 2) / Math.max(0.1, rw);
    const sz = (h - pad * 2) / Math.max(0.1, rd);
    const cam = camRef.current;
    cam.scale = Math.max(10, Math.min(400, Math.min(sx, sz)));
    cam.panX = w / 2;
    cam.panY = h / 2;
    setZoomDisplay(Math.round(cam.scale));
    redraw();
  };

  const resetZoom = () => {
    const cam = camRef.current;
    const { w, h } = sizeRef.current;
    cam.scale = 60;
    cam.panX = w / 2;
    cam.panY = h / 2;
    setZoomDisplay(60);
    redraw();
  };

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const [mx, my] = getMousePos(e);
    zoomAt(mx, my, e.deltaY < 0 ? 1.1 : 1 / 1.1);
  };

  const onMouseDown = (e: React.MouseEvent) => {
    const [mx, my] = getMousePos(e);
    const cam = camRef.current;
    const state = useDesignStore.getState();

    if (e.button === 1 || e.button === 2 || (e.button === 0 && spaceHeldRef.current)) {
      dragRef.current = {
        kind: "pan",
        startX: mx,
        startY: my,
        startPanX: cam.panX,
        startPanY: cam.panY,
      };
      e.preventDefault();
      return;
    }
    if (e.button !== 0) return;

    if (state.tool === "measure") {
      const [wx, wz] = screenToWorld(mx, my, cam);
      addMeasurePoint([wx, 0, wz]);
      return;
    }

    if (state.tool === "room") {
      // Pick a polygon vertex to drag.
      const floor = state.design.room.floor;
      const [wx, wz] = screenToWorld(mx, my, cam);
      let bestIdx = -1;
      let bestD = Infinity;
      for (let i = 0; i < floor.length; i++) {
        const d = Math.hypot(floor[i][0] - wx, floor[i][1] - wz);
        if (d < bestD) {
          bestD = d;
          bestIdx = i;
        }
      }
      // ~12px hit radius
      const radiusMeters = 12 / cam.scale;
      if (bestIdx >= 0 && bestD < radiusMeters) {
        dragRef.current = {
          kind: "vertex",
          index: bestIdx,
          snapshot: state.design,
        };
      }
      return;
    }

    const handle = handleRef.current;
    if (handle && state.selectedId === handle.id) {
      const dx = mx - handle.sx;
      const dy = my - handle.sy;
      if (Math.hypot(dx, dy) <= handle.r + 4) {
        dragRef.current = {
          kind: "rotate",
          id: handle.id,
          snapshot: state.design,
        };
        return;
      }
    }

    const [wx, wz] = screenToWorld(mx, my, cam);
    const hit = pickFurniture(wx, wz, state.design.furniture);
    if (hit) {
      select(hit.id);
      dragRef.current = {
        kind: "move",
        id: hit.id,
        grabDX: hit.position[0] - wx,
        grabDZ: hit.position[2] - wz,
        snapshot: state.design,
      };
    } else {
      select(null);
    }
  };

  const onMouseMove = (e: React.MouseEvent) => {
    const drag = dragRef.current;
    if (drag.kind === "none") return;
    const [mx, my] = getMousePos(e);
    const cam = camRef.current;

    if (drag.kind === "pan") {
      cam.panX = drag.startPanX + (mx - drag.startX);
      cam.panY = drag.startPanY + (my - drag.startY);
      redraw();
      return;
    }

    if (drag.kind === "vertex") {
      const [wx, wz] = screenToWorld(mx, my, cam);
      // Snap to 0.1m grid.
      const sx = Math.round(wx * 10) / 10;
      const sz = Math.round(wz * 10) / 10;
      const pos: Vec2 = [sx, sz];
      useDesignStore.getState().setRoomVertexLive(drag.index, pos);
      return;
    }

    const state = useDesignStore.getState();
    const f = state.design.furniture.find((x) => x.id === drag.id);
    if (!f) return;
    const snapEnabled = state.viewPrefs.snapEnabled;

    if (drag.kind === "move") {
      const [wx, wz] = screenToWorld(mx, my, cam);
      const item = resolveInstance(f);
      const restingY = item ? item.size[1] / 2 : f.position[1];
      let next: Vec3 = [wx + drag.grabDX, restingY, wz + drag.grabDZ];
      next = clampToRoom(next, f, state.design.room.floor);
      if (snapEnabled) {
        next = snapToWalls(next, f, state.design.room.floor);
        next = snapToNeighbors(next, f, state.design.furniture);
      }
      const candidate: FurnitureInstance = { ...f, position: next };
      const colliding = findCollisions(candidate, state.design.furniture);
      updateFurnitureLive(f.id, { position: next });
      setCollidingIds(new Set(colliding.length ? [f.id, ...colliding] : []));
      return;
    }

    if (drag.kind === "rotate") {
      const [wx, wz] = screenToWorld(mx, my, cam);
      const dx = wx - f.position[0];
      const dz = wz - f.position[2];
      const rotationY = Math.atan2(dx, -dz);
      const candidate: FurnitureInstance = { ...f, rotationY };
      const next = clampToRoom(f.position, candidate, state.design.room.floor);
      const moved: FurnitureInstance = { ...candidate, position: next };
      const colliding = findCollisions(moved, state.design.furniture);
      updateFurnitureLive(f.id, { position: next, rotationY });
      setCollidingIds(new Set(colliding.length ? [f.id, ...colliding] : []));
      return;
    }
  };

  const onMouseUp = () => {
    const drag = dragRef.current;
    if (drag.kind === "move" || drag.kind === "rotate" || drag.kind === "vertex") {
      pushHistorySnapshot(drag.snapshot);
    }
    dragRef.current = { kind: "none" };
    setCollidingIds(new Set());
  };

  const cursor =
    tool === "measure"
      ? "crosshair"
      : tool === "room"
      ? "crosshair"
      : spaceHeldRef.current
      ? "grab"
      : "default";

  return (
    <div
      ref={wrapRef}
      style={{ position: "relative", width: "100%", height: "100%" }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas
        ref={canvasRef}
        onWheel={onWheel}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        style={{ display: "block", cursor }}
      />
      <div className="canvas-hint">
        Top view • Scroll: zoom • Right/Space-drag: pan
      </div>
      <div className="zoom-controls">
        <button
          className="ghost"
          title="Zoom out"
          onClick={() => {
            const { w, h } = sizeRef.current;
            zoomAt(w / 2, h / 2, 1 / 1.2);
          }}
        >
          −
        </button>
        <button
          className="ghost"
          title="Fit room to view"
          onClick={fitToRoom}
        >
          Fit
        </button>
        <button
          className="ghost"
          title="Reset zoom (60 px/m)"
          onClick={resetZoom}
        >
          {zoomDisplay} px/m
        </button>
        <button
          className="ghost"
          title="Zoom in"
          onClick={() => {
            const { w, h } = sizeRef.current;
            zoomAt(w / 2, h / 2, 1.2);
          }}
        >
          +
        </button>
      </div>
    </div>
  );
}
