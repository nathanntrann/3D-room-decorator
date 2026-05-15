import { useEffect } from "react";
import { CatalogPanel } from "./ui/CatalogPanel";
import { InspectorPanel } from "./ui/InspectorPanel";
import { Toolbar } from "./ui/Toolbar";
import { HelpOverlay } from "./ui/HelpOverlay";
import { SceneRoot } from "./scene/SceneRoot";
import { Canvas2D } from "./scene2d/Canvas2D";
import { useDesignStore } from "./state/designStore";
import { clearHash, readDesignFromHash } from "./persistence/io";
import { clampToRoom } from "./scene/collision";
import type { Vec3 } from "./persistence/schema";

export default function App() {
  const selectedId = useDesignStore((s) => s.selectedId);
  const removeFurniture = useDesignStore((s) => s.removeFurniture);
  const duplicateFurniture = useDesignStore((s) => s.duplicateFurniture);
  const updateFurniture = useDesignStore((s) => s.updateFurniture);
  const select = useDesignStore((s) => s.select);
  const tool = useDesignStore((s) => s.tool);
  const layout = useDesignStore((s) => s.layout);
  const setLayout = useDesignStore((s) => s.setLayout);
  const setTool = useDesignStore((s) => s.setTool);
  const setTransformMode = useDesignStore((s) => s.setTransformMode);
  const undo = useDesignStore((s) => s.undo);
  const redo = useDesignStore((s) => s.redo);
  const setHelpOpen = useDesignStore((s) => s.setHelpOpen);
  const helpOpen = useDesignStore((s) => s.viewPrefs.helpOpen);

  useEffect(() => {
    if (readDesignFromHash()) clearHash();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Don't steal keystrokes from form inputs.
      const t = e.target;
      if (
        t instanceof HTMLInputElement ||
        t instanceof HTMLTextAreaElement ||
        t instanceof HTMLSelectElement
      ) {
        return;
      }
      // Don't trigger shortcuts when a button has focus (e.g. after toolbar click)
      // — except for the modifier-based ones, which should always work.
      const active = document.activeElement;
      const onButton = active instanceof HTMLButtonElement;
      const mod0 = e.metaKey || e.ctrlKey;
      if (onButton && !mod0 && e.key !== "Escape") return;
      const mod = mod0;

      // Undo / redo
      if (mod && (e.key === "z" || e.key === "Z")) {
        if (e.shiftKey) redo();
        else undo();
        e.preventDefault();
        return;
      }
      if (mod && (e.key === "y" || e.key === "Y")) {
        redo();
        e.preventDefault();
        return;
      }
      // Duplicate
      if (mod && (e.key === "d" || e.key === "D")) {
        if (selectedId) {
          duplicateFurniture(selectedId);
          e.preventDefault();
        }
        return;
      }

      if (e.key === "Escape") {
        if (helpOpen) setHelpOpen(false);
        else select(null);
        return;
      }
      if (e.key === "?" || (e.shiftKey && e.key === "/")) {
        setHelpOpen(!helpOpen);
        e.preventDefault();
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedId) {
          removeFurniture(selectedId);
          e.preventDefault();
        }
        return;
      }

      // Arrow nudge for selected furniture.
      const nudgeKeys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
      if (selectedId && nudgeKeys.includes(e.key)) {
        const step = e.shiftKey ? 0.25 : 0.05;
        const state = useDesignStore.getState();
        const f = state.design.furniture.find((x) => x.id === selectedId);
        if (!f) return;
        let dx = 0;
        let dz = 0;
        if (e.key === "ArrowLeft") dx = -step;
        else if (e.key === "ArrowRight") dx = step;
        else if (e.key === "ArrowUp") dz = -step;
        else if (e.key === "ArrowDown") dz = step;
        const candidate: Vec3 = [
          f.position[0] + dx,
          f.position[1],
          f.position[2] + dz,
        ];
        const clamped = clampToRoom(candidate, f, state.design.room.floor);
        updateFurniture(selectedId, { position: clamped });
        e.preventDefault();
        return;
      }

      if (e.key === "1") setLayout("3d");
      else if (e.key === "2") setLayout("split");
      else if (e.key === "3") setLayout("2d");
      else if (e.key === "v" || e.key === "V") setTool("select");
      else if (e.key === "m" || e.key === "M") setTool("measure");
      else if (e.key === "e" || e.key === "E") setTool("room");
      else if (e.key === "g" || e.key === "G") setTransformMode("translate");
      else if (e.key === "r" || e.key === "R") setTransformMode("rotate");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    selectedId,
    removeFurniture,
    duplicateFurniture,
    updateFurniture,
    select,
    setLayout,
    setTool,
    setTransformMode,
    undo,
    redo,
    setHelpOpen,
    helpOpen,
  ]);

  return (
    <div className="app">
      <CatalogPanel />
      <div className="canvas-wrap">
        <Toolbar />
        <div className={`viewport viewport-${layout}`}>
          {(layout === "3d" || layout === "split") && (
            <div className="view view-3d">
              <SceneRoot />
            </div>
          )}
          {(layout === "2d" || layout === "split") && (
            <div className="view view-2d">
              <Canvas2D />
            </div>
          )}
        </div>
        <div className="hint">
          {tool === "select"
            ? "Click select • Drag to move • Arrows = nudge • ⌘D = duplicate • ? = help"
            : tool === "measure"
            ? "Click two points to measure"
            : "Drag vertices in 2D view to reshape the room. Press V to exit."}
        </div>
      </div>
      <InspectorPanel />
      <HelpOverlay />
    </div>
  );
}
