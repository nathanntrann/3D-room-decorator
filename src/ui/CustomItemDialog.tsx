import { useState } from "react";
import { useDesignStore } from "../state/designStore";
import { toDisplay, fromDisplay, unitSuffix, unitStep } from "../measure/units";

interface Props {
  onClose: () => void;
}

const PRESET_COLORS = [
  "#8a6f4d",
  "#a64b4b",
  "#3d6a8c",
  "#6a8c3d",
  "#8c6a3d",
  "#3d8c8c",
  "#8c3d6a",
  "#555555",
];

export function CustomItemDialog({ onClose }: Props) {
  const addCustomItem = useDesignStore((s) => s.addCustomItem);
  const units = useDesignStore((s) => s.units);
  const suffix = unitSuffix(units);
  const step = unitStep(units);
  const [name, setName] = useState("Custom box");
  // Stored as meters; converted for display.
  const [w, setW] = useState(0.6);
  const [d, setD] = useState(0.6);
  const [h, setH] = useState(0.6);
  const [color, setColor] = useState(PRESET_COLORS[0]);

  const onCreate = () => {
    const cw = Math.max(0.1, w);
    const cd = Math.max(0.1, d);
    const ch = Math.max(0.1, h);
    addCustomItem({
      name: name.trim() || "Custom",
      size: [cw, ch, cd],
      color,
    });
    onClose();
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
    >
      <div
        style={{
          background: "#1f1f1f",
          border: "1px solid #333",
          borderRadius: 8,
          padding: 20,
          width: 340,
          color: "#eee",
        }}
      >
        <h2 style={{ marginTop: 0 }}>New custom item</h2>
        <div className="row">
          <label>Name</label>
          <input
            type="text"
            value={name}
            autoFocus
            onChange={(e) => setName(e.target.value)}
            style={{ flex: 1 }}
          />
        </div>
        <div className="row">
          <label>Width ({suffix})</label>
          <input
            type="number"
            step={step}
            min={units === "m" ? 0.1 : 0.33}
            value={toDisplay(w, units).toFixed(2)}
            onChange={(e) => setW(fromDisplay(parseFloat(e.target.value), units))}
          />
        </div>
        <div className="row">
          <label>Depth ({suffix})</label>
          <input
            type="number"
            step={step}
            min={units === "m" ? 0.1 : 0.33}
            value={toDisplay(d, units).toFixed(2)}
            onChange={(e) => setD(fromDisplay(parseFloat(e.target.value), units))}
          />
        </div>
        <div className="row">
          <label>Height ({suffix})</label>
          <input
            type="number"
            step={step}
            min={units === "m" ? 0.1 : 0.33}
            value={toDisplay(h, units).toFixed(2)}
            onChange={(e) => setH(fromDisplay(parseFloat(e.target.value), units))}
          />
        </div>
        <div className="row" style={{ alignItems: "flex-start" }}>
          <label>Color</label>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", flex: 1 }}>
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                title={c}
                style={{
                  width: 24,
                  height: 24,
                  background: c,
                  border:
                    c === color ? "2px solid #f7a52d" : "1px solid #444",
                  borderRadius: 4,
                  cursor: "pointer",
                  padding: 0,
                }}
              />
            ))}
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              style={{
                width: 28,
                height: 28,
                background: "transparent",
                border: "1px solid #444",
                borderRadius: 4,
                padding: 0,
              }}
            />
          </div>
        </div>
        <div
          style={{
            display: "flex",
            gap: 8,
            justifyContent: "flex-end",
            marginTop: 14,
          }}
        >
          <button className="ghost" onClick={onClose}>
            Cancel
          </button>
          <button onClick={onCreate}>Create</button>
        </div>
      </div>
    </div>
  );
}
