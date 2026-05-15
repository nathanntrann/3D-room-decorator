import { useDesignStore } from "../state/designStore";

interface ShortcutRow {
  keys: string;
  desc: string;
}

interface ShortcutGroup {
  title: string;
  rows: ShortcutRow[];
}

const GROUPS: ShortcutGroup[] = [
  {
    title: "Layout",
    rows: [
      { keys: "1", desc: "3D view" },
      { keys: "2", desc: "Split view" },
      { keys: "3", desc: "2D top view" },
    ],
  },
  {
    title: "Tools",
    rows: [
      { keys: "V", desc: "Select" },
      { keys: "M", desc: "Measure" },
      { keys: "E", desc: "Edit room shape (drag vertices in 2D)" },
      { keys: "G", desc: "Move mode" },
      { keys: "R", desc: "Rotate mode" },
    ],
  },
  {
    title: "Edit",
    rows: [
      { keys: "⌘Z / Ctrl+Z", desc: "Undo" },
      { keys: "⇧⌘Z / Ctrl+Y", desc: "Redo" },
      { keys: "⌘D / Ctrl+D", desc: "Duplicate selection" },
      { keys: "Del / Backspace", desc: "Delete selection" },
      { keys: "← → ↑ ↓", desc: "Nudge 0.05 m (Shift = 0.25 m)" },
      { keys: "Esc", desc: "Deselect / close" },
    ],
  },
  {
    title: "View",
    rows: [
      { keys: "Scroll", desc: "Zoom in 2D" },
      { keys: "Right / Space-drag", desc: "Pan in 2D" },
      { keys: "?", desc: "Toggle this help" },
    ],
  },
];

export function HelpOverlay() {
  const open = useDesignStore((s) => s.viewPrefs.helpOpen);
  const setHelpOpen = useDesignStore((s) => s.setHelpOpen);
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={() => setHelpOpen(false)}>
      <div
        className="modal"
        role="dialog"
        aria-label="Keyboard shortcuts"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h2>Keyboard shortcuts</h2>
          <button
            className="icon-btn"
            onClick={() => setHelpOpen(false)}
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <div className="modal-body">
          {GROUPS.map((g) => (
            <div key={g.title} className="shortcut-group">
              <h3>{g.title}</h3>
              {g.rows.map((r) => (
                <div key={r.keys} className="shortcut-row">
                  <kbd>{r.keys}</kbd>
                  <span>{r.desc}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
