import { useMemo, useState } from "react";
import { BUILTIN_CATALOG, type CatalogItem } from "../catalog/catalog";
import { useDesignStore } from "../state/designStore";
import { formatLength } from "../measure/units";
import { IconPlus, IconTrash } from "./Icons";
import { CustomItemDialog } from "./CustomItemDialog";

export function CatalogPanel() {
  const addFurniture = useDesignStore((s) => s.addFurniture);
  const furniture = useDesignStore((s) => s.design.furniture);
  const customCatalog = useDesignStore((s) => s.design.customCatalog);
  const removeCustomItem = useDesignStore((s) => s.removeCustomItem);
  const selectedId = useDesignStore((s) => s.selectedId);
  const units = useDesignStore((s) => s.units);
  const [query, setQuery] = useState("");
  const [showDialog, setShowDialog] = useState(false);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const f of furniture) m.set(f.catalogId, (m.get(f.catalogId) ?? 0) + 1);
    return m;
  }, [furniture]);

  const selectedCatalogId = selectedId
    ? furniture.find((f) => f.id === selectedId)?.catalogId ?? null
    : null;

  const customAsCatalog: CatalogItem[] = useMemo(
    () =>
      customCatalog.map((c) => ({
        id: c.id,
        name: c.name,
        size: c.size,
        color: c.color,
        model: "box",
        custom: true,
      })),
    [customCatalog],
  );

  const filterFn = (c: CatalogItem) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return c.name.toLowerCase().includes(q);
  };

  const builtinFiltered = BUILTIN_CATALOG.filter(filterFn);
  const customFiltered = customAsCatalog.filter(filterFn);

  const renderItem = (c: CatalogItem) => {
    const count = counts.get(c.id) ?? 0;
    const isSelected = c.id === selectedCatalogId;
    return (
      <div
        key={c.id}
        className={`catalog-item${isSelected ? " is-selected" : ""}`}
        onClick={() => addFurniture(c.id)}
      >
        <div className="catalog-swatch" style={{ background: c.color }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="catalog-name">
            <span>{c.name}</span>
            {count > 0 && <span className="catalog-count">×{count}</span>}
          </div>
          <div className="catalog-dims">
            {formatLength(c.size[0], units)} × {formatLength(c.size[2], units)} ×{" "}
            {formatLength(c.size[1], units)}
          </div>
        </div>
        {c.custom && (
          <button
            className="icon-btn"
            title="Remove from custom catalog"
            onClick={(e) => {
              e.stopPropagation();
              removeCustomItem(c.id);
            }}
            style={{ padding: 2 }}
          >
            <IconTrash size={14} />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="panel">
      <h2>Catalog</h2>
      <input
        type="text"
        placeholder="Search…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={{ width: "100%", marginBottom: 8 }}
      />
      <p style={{ fontSize: 11, color: "#888", margin: "0 0 8px" }}>
        Click to add. Spawns at center.
      </p>
      {builtinFiltered.map(renderItem)}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: 14,
          marginBottom: 6,
        }}
      >
        <h3 style={{ margin: 0, fontSize: 12, color: "#bbb", letterSpacing: 0.5 }}>
          CUSTOM
        </h3>
        <button
          className="icon-btn"
          title="Add custom item"
          onClick={() => setShowDialog(true)}
          style={{ padding: 4 }}
        >
          <IconPlus size={14} />
        </button>
      </div>
      {customFiltered.length === 0 ? (
        <div style={{ fontSize: 11, color: "#777" }}>
          {query ? "No matches." : "No custom items yet. Click + to add one."}
        </div>
      ) : (
        customFiltered.map(renderItem)
      )}

      {builtinFiltered.length === 0 && customFiltered.length === 0 && (
        <div style={{ fontSize: 12, color: "#888" }}>No matches.</div>
      )}

      {showDialog && <CustomItemDialog onClose={() => setShowDialog(false)} />}
    </div>
  );
}
