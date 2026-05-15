import { DesignSchema, DEFAULT_DESIGN, SCHEMA_VERSION, type Design } from "./schema";

const STORAGE_KEY = "room-decorator-3d:autosave";
const HASH_PREFIX = "#d=";

/**
 * Migrate older payloads to the current schema. Add a case here for each
 * breaking schema version bump.
 */
export function migrate(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const obj = raw as Record<string, unknown>;
  let v = typeof obj.version === "number" ? obj.version : 0;
  let cur: Record<string, unknown> = obj;
  if (v === 1) {
    cur = { ...cur, version: 2, rulers: [] };
    v = 2;
  }
  if (v === 2) {
    // v2 had Room.size = [w, h, d]; v3 has Room.floor = [[x,z]...] + height.
    const room = (cur.room as { size?: [number, number, number] }) ?? {};
    const size = room.size ?? [5, 2.7, 4];
    const [w, h, d] = size;
    cur = {
      ...cur,
      version: 3,
      room: {
        floor: [
          [-w / 2, -d / 2],
          [w / 2, -d / 2],
          [w / 2, d / 2],
          [-w / 2, d / 2],
        ],
        height: h,
      },
      customCatalog: (cur.customCatalog as unknown[]) ?? [],
    };
    v = 3;
  }
  if (v !== SCHEMA_VERSION) cur.version = SCHEMA_VERSION;
  return cur;
}

/** Parse + validate; returns DEFAULT_DESIGN on failure. */
export function parseDesign(raw: unknown): Design {
  const migrated = migrate(raw);
  const result = DesignSchema.safeParse(migrated);
  if (!result.success) {
    console.warn("Invalid design payload, using default", result.error);
    return DEFAULT_DESIGN;
  }
  return result.data;
}

export function serializeDesign(d: Design): string {
  return JSON.stringify(d);
}

// --- localStorage autosave ---
export function loadAutosave(): Design | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return parseDesign(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveAutosave(d: Design): void {
  try {
    localStorage.setItem(STORAGE_KEY, serializeDesign(d));
  } catch {
    /* quota / private mode — ignore */
  }
}

// --- File download / upload ---
export function downloadDesign(d: Design, filename = "room-design.json"): void {
  const blob = new Blob([serializeDesign(d)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function loadDesignFromFile(file: File): Promise<Design> {
  const text = await file.text();
  return parseDesign(JSON.parse(text));
}

// --- Share-by-link (URL hash) ---
// We base64url-encode the JSON. For larger scenes this could be compressed
// (e.g., with lz-string), but v1 stays dependency-free.

function toBase64Url(s: string): string {
  return btoa(unescape(encodeURIComponent(s)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}
function fromBase64Url(s: string): string {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const b64 = (s + pad).replace(/-/g, "+").replace(/_/g, "/");
  return decodeURIComponent(escape(atob(b64)));
}

export function buildShareLink(d: Design): string {
  const encoded = toBase64Url(serializeDesign(d));
  const url = new URL(window.location.href);
  url.hash = `${HASH_PREFIX.slice(1)}${encoded}`;
  return url.toString();
}

export function readDesignFromHash(): Design | null {
  const h = window.location.hash;
  if (!h.startsWith(HASH_PREFIX)) return null;
  try {
    const encoded = h.slice(HASH_PREFIX.length);
    return parseDesign(JSON.parse(fromBase64Url(encoded)));
  } catch {
    return null;
  }
}

export function clearHash(): void {
  history.replaceState(null, "", window.location.pathname + window.location.search);
}
