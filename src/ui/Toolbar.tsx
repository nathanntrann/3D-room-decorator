import { useDesignStore } from "../state/designStore";
import type React from "react";
import {
  IconCursor,
  IconRuler,
  IconMove,
  IconRotate,
  IconCube,
  IconSplit,
  IconSquare,
  IconUndo,
  IconRedo,
  IconGrid,
  IconMagnet,
  IconHelp,
  IconRoom,
} from "./Icons";

export function Toolbar() {
  const tool = useDesignStore((s) => s.tool);
  const setTool = useDesignStore((s) => s.setTool);
  const layout = useDesignStore((s) => s.layout);
  const setLayout = useDesignStore((s) => s.setLayout);
  const transformMode = useDesignStore((s) => s.transformMode);
  const setTransformMode = useDesignStore((s) => s.setTransformMode);
  const clearRulers = useDesignStore((s) => s.clearRulers);
  const rulerCount = useDesignStore((s) => s.design.rulers.length);
  const undo = useDesignStore((s) => s.undo);
  const redo = useDesignStore((s) => s.redo);
  const canUndo = useDesignStore((s) => s.past.length > 0);
  const canRedo = useDesignStore((s) => s.future.length > 0);
  const viewPrefs = useDesignStore((s) => s.viewPrefs);
  const toggleGrid = useDesignStore((s) => s.toggleGrid);
  const toggleSnap = useDesignStore((s) => s.toggleSnap);
  const setHelpOpen = useDesignStore((s) => s.setHelpOpen);

  // Keep keyboard focus on the canvas after a toolbar click so shortcuts stay live.
  const noFocus = (e: React.MouseEvent) => e.preventDefault();

  return (
    <div
      className="toolbar"
      role="toolbar"
      aria-label="Editor toolbar"
      onMouseDown={noFocus}
    >
      <div className="seg">
        <button
          className={`icon-btn ${tool === "select" ? "active" : ""}`}
          onClick={() => setTool("select")}
          title="Select / Move (V)"
          aria-label="Select tool"
        >
          <IconCursor /> <span>Select</span>
        </button>
        <button
          className={`icon-btn ${tool === "measure" ? "active" : ""}`}
          onClick={() => setTool("measure")}
          title="Measure (M)"
          aria-label="Measure tool"
        >
          <IconRuler /> <span>Measure</span>
        </button>
        <button
          className={`icon-btn ${tool === "room" ? "active" : ""}`}
          onClick={() => setTool("room")}
          title="Edit room shape (E) — drag vertices in 2D"
          aria-label="Edit room shape"
        >
          <IconRoom /> <span>Room</span>
        </button>
      </div>

      {tool === "select" && (
        <div className="seg">
          <button
            className={`icon-btn ${transformMode === "translate" ? "active" : ""}`}
            onClick={() => setTransformMode("translate")}
            title="Move (G)"
            aria-label="Move mode"
          >
            <IconMove />
          </button>
          <button
            className={`icon-btn ${transformMode === "rotate" ? "active" : ""}`}
            onClick={() => setTransformMode("rotate")}
            title="Rotate (R)"
            aria-label="Rotate mode"
          >
            <IconRotate />
          </button>
        </div>
      )}

      {tool === "measure" && rulerCount > 0 && (
        <button className="icon-btn" onClick={clearRulers} title="Clear rulers">
          Clear ({rulerCount})
        </button>
      )}

      <div className="seg">
        <button
          className="icon-btn"
          onClick={undo}
          disabled={!canUndo}
          title="Undo (⌘Z)"
          aria-label="Undo"
        >
          <IconUndo />
        </button>
        <button
          className="icon-btn"
          onClick={redo}
          disabled={!canRedo}
          title="Redo (⇧⌘Z)"
          aria-label="Redo"
        >
          <IconRedo />
        </button>
      </div>

      <div className="seg">
        <button
          className={`icon-btn ${viewPrefs.showGrid ? "active" : ""}`}
          onClick={toggleGrid}
          title="Toggle grid"
          aria-label="Toggle grid"
        >
          <IconGrid />
        </button>
        <button
          className={`icon-btn ${viewPrefs.snapEnabled ? "active" : ""}`}
          onClick={toggleSnap}
          title="Toggle snap (walls + neighbors)"
          aria-label="Toggle snap"
        >
          <IconMagnet />
        </button>
      </div>

      <div className="seg">
        <button
          className={`icon-btn ${layout === "3d" ? "active" : ""}`}
          onClick={() => setLayout("3d")}
          title="3D only (1)"
          aria-label="3D view"
        >
          <IconCube />
        </button>
        <button
          className={`icon-btn ${layout === "split" ? "active" : ""}`}
          onClick={() => setLayout("split")}
          title="Split (2)"
          aria-label="Split view"
        >
          <IconSplit />
        </button>
        <button
          className={`icon-btn ${layout === "2d" ? "active" : ""}`}
          onClick={() => setLayout("2d")}
          title="2D top view (3)"
          aria-label="2D view"
        >
          <IconSquare />
        </button>
      </div>

      <button
        className="icon-btn"
        onClick={() => setHelpOpen(true)}
        title="Keyboard shortcuts (?)"
        aria-label="Help"
      >
        <IconHelp />
      </button>
    </div>
  );
}
