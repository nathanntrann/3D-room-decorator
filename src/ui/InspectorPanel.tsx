import { useRef, useState } from "react";
import { useDesignStore } from "../state/designStore";
import { getCatalogItem, resolveInstance } from "../catalog/catalog";
import {
  buildShareLink,
  downloadDesign,
  loadDesignFromFile,
} from "../persistence/io";
import { formatLength, toDisplay, fromDisplay, unitSuffix, unitStep, M_TO_FT } from "../measure/units";
import { findCollisions } from "../scene/collision";
import type { Vec2, Vec3 } from "../persistence/schema";
import { floorAABB, floorSizeXZ, polygonArea } from "../scene/polygon";
import { IconCopy, IconTrash } from "./Icons";

const INSPECTOR_COLORS = [
  "#8a6f4d",
  "#a64b4b",
  "#3d6a8c",
  "#6a8c3d",
  "#8c6a3d",
  "#3d8c8c",
  "#8c3d6a",
  "#555555",
];

export function InspectorPanel() {
  const design = useDesignStore((s) => s.design);
  const selectedId = useDesignStore((s) => s.selectedId);
  const updateFurniture = useDesignStore((s) => s.updateFurniture);
  const duplicateFurniture = useDesignStore((s) => s.duplicateFurniture);
  const removeFurniture = useDesignStore((s) => s.removeFurniture);
  const setRoomFloor = useDesignStore((s) => s.setRoomFloor);
  const setRoomHeight = useDesignStore((s) => s.setRoomHeight);
  const setRoomVertex = useDesignStore((s) => s.setRoomVertex);
  const units = useDesignStore((s) => s.units);
  const setUnits = useDesignStore((s) => s.setUnits);
  const loadDesign = useDesignStore((s) => s.loadDesign);
  const resetDesign = useDesignStore((s) => s.resetDesign);

  const fileInput = useRef<HTMLInputElement>(null);
  const [shareMsg, setShareMsg] = useState<string | null>(null);

  const selected = design.furniture.find((f) => f.id === selectedId);
  const item = selected ? resolveInstance(selected) : null;
  const catalogDefault = selected ? getCatalogItem(selected.catalogId) : null;

  const [roomW, roomD] = floorSizeXZ(design.room.floor);
  const isRect = design.room.floor.length === 4;
  const suffix = unitSuffix(units);
  const step = unitStep(units);

  const onRectDim = (axis: "w" | "d", v: number) => {
    const meters = fromDisplay(v, units);
    const w = axis === "w" ? Math.max(0.5, meters) : roomW;
    const d = axis === "d" ? Math.max(0.5, meters) : roomD;
    const hw = w / 2;
    const hd = d / 2;
    // CCW rectangle
    setRoomFloor([
      [-hw, -hd],
      [hw, -hd],
      [hw, hd],
      [-hw, hd],
    ]);
  };

  const onResetRect = () => {
    setRoomFloor([
      [-2.5, -2],
      [2.5, -2],
      [2.5, 2],
      [-2.5, 2],
    ]);
  };

  const onShare = async () => {
    const link = buildShareLink(design);
    try {
      await navigator.clipboard.writeText(link);
      setShareMsg("Link copied to clipboard");
    } catch {
      setShareMsg(link);
    }
    setTimeout(() => setShareMsg(null), 3000);
  };

  const collisions = selected
    ? findCollisions(selected, design.furniture)
        .map((id) => {
          const f = design.furniture.find((x) => x.id === id);
          return f ? resolveInstance(f)?.name ?? "?" : "?";
        })
    : [];

  const floorArea = polygonArea(design.room.floor);

  return (
    <div className="panel right">
      <h2>Room</h2>
      {isRect ? (
        <>
          <div className="row">
            <label>Width</label>
            <input
              type="number"
              step={step}
              value={toDisplay(roomW, units).toFixed(2)}
              onChange={(e) => onRectDim("w", parseFloat(e.target.value))}
            />
            <span className="unit-suffix">{suffix}</span>
          </div>
          <div className="row">
            <label>Depth</label>
            <input
              type="number"
              step={step}
              value={toDisplay(roomD, units).toFixed(2)}
              onChange={(e) => onRectDim("d", parseFloat(e.target.value))}
            />
            <span className="unit-suffix">{suffix}</span>
          </div>
        </>
      ) : (
        <div style={{ fontSize: 12, color: "#bbb", marginBottom: 6 }}>
          Custom polygon · {design.room.floor.length} vertices ·{" "}
          {formatLength(roomW, units)} × {formatLength(roomD, units)} bbox
        </div>
      )}
      <div className="row">
        <label>Height</label>
        <input
          type="number"
          step={step}
          value={toDisplay(design.room.height, units).toFixed(2)}
          onChange={(e) =>
            setRoomHeight(Math.max(0.5, fromDisplay(parseFloat(e.target.value), units)))
          }
        />
        <span className="unit-suffix">{suffix}</span>
      </div>
      <div className="row">
        <label>Units</label>
        <div style={{ display: "flex", gap: 4 }}>
          <button
            className={units === "m" ? "" : "ghost"}
            onClick={() => setUnits("m")}
          >
            Metric (m)
          </button>
          <button
            className={units === "ft" ? "" : "ghost"}
            onClick={() => setUnits("ft")}
          >
            Imperial (ft)
          </button>
        </div>
      </div>
      {!isRect && (
        <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
          <button className="ghost" onClick={onResetRect}>
            Reset to rectangle
          </button>
        </div>
      )}
      <details style={{ marginTop: 6 }}>
        <summary style={{ fontSize: 12, cursor: "pointer", color: "#bbb" }}>
          Vertices ({design.room.floor.length})
        </summary>
        <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 4 }}>
          {design.room.floor.map((v, i) => (
            <div key={i} className="row">
              <label style={{ width: 24 }}>#{i}</label>
              <input
                type="number"
                step={step}
                value={toDisplay(v[0], units).toFixed(2)}
                style={{ width: 64 }}
                onChange={(e) =>
                  setRoomVertex(i, [
                    fromDisplay(parseFloat(e.target.value), units),
                    v[1],
                  ] as Vec2)
                }
              />
              <input
                type="number"
                step={step}
                value={toDisplay(v[1], units).toFixed(2)}
                style={{ width: 64 }}
                onChange={(e) =>
                  setRoomVertex(i, [
                    v[0],
                    fromDisplay(parseFloat(e.target.value), units),
                  ] as Vec2)
                }
              />
              <span className="unit-suffix">{suffix}</span>
            </div>
          ))}
        </div>
      </details>

      <h2 style={{ marginTop: 18 }}>Selection</h2>
      {selected && item ? (
        <>
          <div className="selection-head">
            <span>{item.name}</span>
            <div style={{ display: "flex", gap: 4 }}>
              <button
                className="icon-btn"
                title="Duplicate (⌘D)"
                onClick={() => duplicateFurniture(selected.id)}
              >
                <IconCopy />
              </button>
              <button
                className="icon-btn"
                title="Delete (Del)"
                onClick={() => removeFurniture(selected.id)}
              >
                <IconTrash />
              </button>
            </div>
          </div>
          {collisions.length > 0 && (
            <div className="collision-strip">
              Overlaps: {collisions.join(", ")}
            </div>
          )}
          <div className="row">
            <label>X</label>
            <input
              type="number"
              step={step}
              value={toDisplay(selected.position[0], units).toFixed(2)}
              onChange={(e) =>
                updateFurniture(selected.id, {
                  position: [
                    fromDisplay(parseFloat(e.target.value), units),
                    selected.position[1],
                    selected.position[2],
                  ],
                })
              }
            />
            <span className="unit-suffix">{suffix}</span>
          </div>
          <div className="row">
            <label>Z</label>
            <input
              type="number"
              step={step}
              value={toDisplay(selected.position[2], units).toFixed(2)}
              onChange={(e) =>
                updateFurniture(selected.id, {
                  position: [
                    selected.position[0],
                    selected.position[1],
                    fromDisplay(parseFloat(e.target.value), units),
                  ],
                })
              }
            />
            <span className="unit-suffix">{suffix}</span>
          </div>
          <div className="row">
            <label>Rotation</label>
            <input
              type="range"
              min={0}
              max={360}
              step={15}
              value={Math.round(((selected.rotationY * 180) / Math.PI + 360) % 360)}
              onChange={(e) =>
                updateFurniture(selected.id, {
                  rotationY: (parseFloat(e.target.value) * Math.PI) / 180,
                })
              }
              style={{ flex: 2, width: "auto" }}
            />
            <span style={{ fontSize: 11, color: "#bbb", width: 36, textAlign: "right" }}>
              {Math.round(((selected.rotationY * 180) / Math.PI + 360) % 360)}°
            </span>
          </div>

          <h3>Size</h3>
          {(["W", "H", "D"] as const).map((label, axis) => (
            <div className="row" key={label}>
              <label>{label}</label>
              <input
                type="number"
                step={step}
                min={0.1}
                value={toDisplay(item.size[axis], units).toFixed(2)}
                onChange={(e) => {
                  const v = Math.max(0.1, fromDisplay(parseFloat(e.target.value), units));
                  const cur = (selected.sizeOverride ?? item.size) as Vec3;
                  const next: Vec3 = [cur[0], cur[1], cur[2]];
                  next[axis] = v;
                  // Drop override if it matches catalog exactly.
                  const def = catalogDefault?.size;
                  const matches =
                    def && next[0] === def[0] && next[1] === def[1] && next[2] === def[2];
                  updateFurniture(selected.id, {
                    sizeOverride: matches ? undefined : next,
                    // Keep piece resting on the floor when height changes.
                    position: [selected.position[0], next[1] / 2, selected.position[2]],
                  });
                }}
              />
              <span className="unit-suffix">{suffix}</span>
            </div>
          ))}
          {selected.sizeOverride && catalogDefault && (
            <button
              className="ghost"
              style={{ width: "100%", marginTop: 4 }}
              onClick={() =>
                updateFurniture(selected.id, {
                  sizeOverride: undefined,
                  position: [
                    selected.position[0],
                    catalogDefault.size[1] / 2,
                    selected.position[2],
                  ],
                })
              }
            >
              Reset to catalog size
            </button>
          )}

          <h3>Color</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
            {INSPECTOR_COLORS.map((c) => (
              <button
                key={c}
                title={c}
                onClick={() =>
                  updateFurniture(selected.id, {
                    colorOverride: c === catalogDefault?.color ? undefined : c,
                  })
                }
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 4,
                  background: c,
                  border:
                    item.color.toLowerCase() === c.toLowerCase()
                      ? "2px solid #f7a52d"
                      : "1px solid #444",
                  cursor: "pointer",
                  padding: 0,
                }}
              />
            ))}
            <input
              type="color"
              value={item.color}
              onChange={(e) =>
                updateFurniture(selected.id, {
                  colorOverride:
                    e.target.value === catalogDefault?.color ? undefined : e.target.value,
                })
              }
              style={{ width: 28, height: 22, padding: 0, background: "none", border: "1px solid #444" }}
            />
          </div>
          {selected.colorOverride && (
            <button
              className="ghost"
              style={{ width: "100%", marginTop: 4 }}
              onClick={() => updateFurniture(selected.id, { colorOverride: undefined })}
            >
              Use catalog color
            </button>
          )}

          <h3>Clearance</h3>
          <Clearance
            position={selected.position}
            size={item.size}
            rotationY={selected.rotationY}
            floor={design.room.floor}
            units={units}
          />
        </>
      ) : (
        <div style={{ fontSize: 12, color: "#888" }}>
          Select a piece of furniture to inspect.
        </div>
      )}

      <h2 style={{ marginTop: 18 }}>Design</h2>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        <button onClick={() => downloadDesign(design)}>Save .json</button>
        <button className="ghost" onClick={() => fileInput.current?.click()}>
          Load
        </button>
        <button onClick={onShare}>Share link</button>
        <button className="ghost" onClick={resetDesign}>
          Reset
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json"
          style={{ display: "none" }}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (file) loadDesign(await loadDesignFromFile(file));
            e.target.value = "";
          }}
        />
      </div>
      {shareMsg && (
        <div style={{ fontSize: 12, color: "#7cd97c", marginTop: 6 }}>{shareMsg}</div>
      )}

      <div className="scene-stats">
        {design.furniture.length} item{design.furniture.length === 1 ? "" : "s"} •{" "}
        {design.rulers.length} ruler{design.rulers.length === 1 ? "" : "s"} •{" "}
        {units === "m"
          ? `${floorArea.toFixed(1)} m² floor`
          : `${(floorArea * M_TO_FT * M_TO_FT).toFixed(1)} ft² floor`}
      </div>
    </div>
  );
}

function Clearance({
  position,
  size,
  rotationY,
  floor,
  units,
}: {
  position: Vec3;
  size: [number, number, number];
  rotationY: number;
  floor: Vec2[];
  units: "m" | "ft";
}) {
  const c = Math.abs(Math.cos(rotationY));
  const s = Math.abs(Math.sin(rotationY));
  const halfW = (size[0] * c + size[2] * s) / 2;
  const halfD = (size[0] * s + size[2] * c) / 2;
  const bb = floorAABB(floor);
  const left = position[0] - halfW - bb.minX;
  const right = bb.maxX - (position[0] + halfW);
  const back = position[2] - halfD - bb.minZ;
  const front = bb.maxZ - (position[2] + halfD);
  return (
    <div style={{ fontSize: 12, color: "#bbb" }}>
      <div>← {formatLength(Math.max(0, left), units)}</div>
      <div>→ {formatLength(Math.max(0, right), units)}</div>
      <div>↑ {formatLength(Math.max(0, back), units)} (back)</div>
      <div>↓ {formatLength(Math.max(0, front), units)} (front)</div>
    </div>
  );
}
