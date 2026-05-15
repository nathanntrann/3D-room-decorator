import { useMemo } from "react";
import { Edges, RoundedBox } from "@react-three/drei";

/**
 * Stylized procedural furniture models. Each model is a composition of
 * primitive meshes scaled to fit the catalog item's [w, h, d] bounding box
 * (centered at the origin, with feet at y = -h/2 — the parent <group> raises
 * the whole thing to its world position which already includes y = h/2).
 *
 * Outline color is applied as a parent <Edges /> on each component to give a
 * cohesive "selected"/"colliding" feedback. The dispatch lives in Furniture.tsx.
 */

export interface ModelProps {
  size: [number, number, number];
  color: string;
  edgeColor: string;
  edgeWidth: number;
  emissive: string;
}

function darken(hex: string, amt = 0.7): string {
  // very small helper: parse #rrggbb and multiply each channel
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 0xff) * amt)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 0xff) * amt)));
  const b = Math.max(0, Math.min(255, Math.round((n & 0xff) * amt)));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

function lighten(hex: string, amt = 1.2): string {
  return darken(hex, amt);
}

// ---------- generic stylized box (fallback / custom items) ----------
export function BoxModel({ size, color, edgeColor, edgeWidth, emissive }: ModelProps) {
  const minDim = Math.min(...size);
  const radius = Math.min(0.03, minDim * 0.08);
  return (
    <RoundedBox args={size} radius={radius} smoothness={2} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.6} metalness={0.05} emissive={emissive} />
      <Edges color={edgeColor} lineWidth={edgeWidth} />
    </RoundedBox>
  );
}

// ---------- sofa ----------
export function SofaModel({ size, color, edgeColor, edgeWidth, emissive }: ModelProps) {
  const [w, h, d] = size;
  const seatH = h * 0.45;
  const backH = h * 0.55;
  const armW = Math.min(0.12, w * 0.08);
  const cushionInset = 0.02;
  const dark = useMemo(() => darken(color, 0.85), [color]);
  return (
    <group position={[0, -h / 2, 0]}>
      {/* base */}
      <mesh position={[0, seatH * 0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, seatH * 0.6, d]} />
        <meshStandardMaterial color={dark} roughness={0.7} emissive={emissive} />
      </mesh>
      {/* seat cushion */}
      <RoundedBox
        args={[w - armW * 2 - cushionInset, seatH * 0.55, d - cushionInset * 2]}
        radius={0.04}
        smoothness={2}
        position={[0, seatH * 0.75, 0.02]}
        castShadow
      >
        <meshStandardMaterial color={color} roughness={0.55} emissive={emissive} />
      </RoundedBox>
      {/* back rest */}
      <RoundedBox
        args={[w - armW * 2, backH, d * 0.25]}
        radius={0.04}
        smoothness={2}
        position={[0, seatH + backH / 2, -d / 2 + d * 0.15]}
        castShadow
      >
        <meshStandardMaterial color={color} roughness={0.55} emissive={emissive} />
      </RoundedBox>
      {/* arm rests */}
      {[-1, 1].map((s) => (
        <RoundedBox
          key={s}
          args={[armW, seatH + backH * 0.5, d * 0.95]}
          radius={0.03}
          smoothness={2}
          position={[(s * (w - armW)) / 2, (seatH + backH * 0.5) / 2, 0]}
          castShadow
        >
          <meshStandardMaterial color={dark} roughness={0.65} emissive={emissive} />
        </RoundedBox>
      ))}
      <SelectionShell size={size} edgeColor={edgeColor} edgeWidth={edgeWidth} />
    </group>
  );
}

// ---------- armchair ----------
export function ArmchairModel(props: ModelProps) {
  // Same composition as sofa — looks like a 1-seat sofa naturally.
  return <SofaModel {...props} />;
}

// ---------- coffee table ----------
export function CoffeeTableModel({ size, color, edgeColor, edgeWidth, emissive }: ModelProps) {
  const [w, h, d] = size;
  const topT = Math.min(0.05, h * 0.18);
  const legT = Math.min(0.05, h * 0.15);
  const dark = useMemo(() => darken(color, 0.7), [color]);
  return (
    <group position={[0, -h / 2, 0]}>
      <RoundedBox
        args={[w, topT, d]}
        radius={0.015}
        smoothness={2}
        position={[0, h - topT / 2, 0]}
        castShadow
      >
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.1} emissive={emissive} />
      </RoundedBox>
      {/* shelf */}
      <mesh position={[0, h * 0.35, 0]} castShadow>
        <boxGeometry args={[w * 0.9, 0.02, d * 0.9]} />
        <meshStandardMaterial color={dark} roughness={0.55} emissive={emissive} />
      </mesh>
      {[
        [w / 2 - legT, d / 2 - legT],
        [-w / 2 + legT, d / 2 - legT],
        [w / 2 - legT, -d / 2 + legT],
        [-w / 2 + legT, -d / 2 + legT],
      ].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, (h - topT) / 2, lz]} castShadow>
          <boxGeometry args={[legT, h - topT, legT]} />
          <meshStandardMaterial color={dark} roughness={0.55} emissive={emissive} />
        </mesh>
      ))}
      <SelectionShell size={size} edgeColor={edgeColor} edgeWidth={edgeWidth} />
    </group>
  );
}

// ---------- dining table ----------
export function DiningTableModel(props: ModelProps) {
  return <CoffeeTableModel {...props} />;
}

// ---------- chair ----------
export function ChairModel({ size, color, edgeColor, edgeWidth, emissive }: ModelProps) {
  const [w, h, d] = size;
  const seatY = h * 0.5;
  const seatT = 0.04;
  const legT = 0.04;
  const dark = useMemo(() => darken(color, 0.8), [color]);
  return (
    <group position={[0, -h / 2, 0]}>
      {/* seat */}
      <mesh position={[0, seatY, 0]} castShadow>
        <boxGeometry args={[w * 0.95, seatT, d * 0.95]} />
        <meshStandardMaterial color={color} roughness={0.55} emissive={emissive} />
      </mesh>
      {/* back */}
      <mesh position={[0, seatY + (h - seatY) / 2, -d / 2 + legT]} castShadow>
        <boxGeometry args={[w * 0.9, h - seatY - 0.02, 0.03]} />
        <meshStandardMaterial color={color} roughness={0.55} emissive={emissive} />
      </mesh>
      {/* 4 legs */}
      {[
        [w / 2 - legT, d / 2 - legT],
        [-w / 2 + legT, d / 2 - legT],
        [w / 2 - legT, -d / 2 + legT],
        [-w / 2 + legT, -d / 2 + legT],
      ].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, seatY / 2, lz]} castShadow>
          <boxGeometry args={[legT, seatY, legT]} />
          <meshStandardMaterial color={dark} roughness={0.6} emissive={emissive} />
        </mesh>
      ))}
      <SelectionShell size={size} edgeColor={edgeColor} edgeWidth={edgeWidth} />
    </group>
  );
}

// ---------- bed ----------
export function BedModel({ size, color, edgeColor, edgeWidth, emissive }: ModelProps) {
  const [w, h, d] = size;
  const frameH = h * 0.45;
  const mattressH = h * 0.4;
  const headboardH = h * 1.7;
  const dark = useMemo(() => darken(color, 0.65), [color]);
  const light = useMemo(() => lighten(color, 1.1), [color]);
  return (
    <group position={[0, -h / 2, 0]}>
      {/* frame */}
      <mesh position={[0, frameH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, frameH, d]} />
        <meshStandardMaterial color={dark} roughness={0.7} emissive={emissive} />
      </mesh>
      {/* mattress */}
      <RoundedBox
        args={[w * 0.97, mattressH, d * 0.97]}
        radius={0.04}
        smoothness={2}
        position={[0, frameH + mattressH / 2, 0]}
        castShadow
      >
        <meshStandardMaterial color={light} roughness={0.5} emissive={emissive} />
      </RoundedBox>
      {/* pillow(s) */}
      <RoundedBox
        args={[w * 0.4, mattressH * 0.5, d * 0.15]}
        radius={0.03}
        smoothness={2}
        position={[-w * 0.22, frameH + mattressH + mattressH * 0.25, -d / 2 + d * 0.12]}
        castShadow
      >
        <meshStandardMaterial color="#f0f0f0" roughness={0.6} />
      </RoundedBox>
      <RoundedBox
        args={[w * 0.4, mattressH * 0.5, d * 0.15]}
        radius={0.03}
        smoothness={2}
        position={[w * 0.22, frameH + mattressH + mattressH * 0.25, -d / 2 + d * 0.12]}
        castShadow
      >
        <meshStandardMaterial color="#f0f0f0" roughness={0.6} />
      </RoundedBox>
      {/* headboard */}
      <mesh position={[0, headboardH / 2, -d / 2 - 0.03]} castShadow>
        <boxGeometry args={[w, headboardH, 0.06]} />
        <meshStandardMaterial color={dark} roughness={0.7} emissive={emissive} />
      </mesh>
      <SelectionShell size={size} edgeColor={edgeColor} edgeWidth={edgeWidth} />
    </group>
  );
}

// ---------- bookshelf ----------
export function BookshelfModel({ size, color, edgeColor, edgeWidth, emissive }: ModelProps) {
  const [w, h, d] = size;
  const shelfT = 0.025;
  const sideT = 0.03;
  const shelves = 5;
  return (
    <group position={[0, -h / 2, 0]}>
      {/* back panel */}
      <mesh position={[0, h / 2, -d / 2 + 0.01]} castShadow receiveShadow>
        <boxGeometry args={[w, h, 0.02]} />
        <meshStandardMaterial color={darken(color, 0.7)} roughness={0.8} emissive={emissive} />
      </mesh>
      {/* sides */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * (w - sideT)) / 2, h / 2, 0]} castShadow>
          <boxGeometry args={[sideT, h, d]} />
          <meshStandardMaterial color={color} roughness={0.7} emissive={emissive} />
        </mesh>
      ))}
      {/* shelves */}
      {Array.from({ length: shelves }).map((_, i) => {
        const y = (i / (shelves - 1)) * (h - shelfT) + shelfT / 2;
        return (
          <mesh key={i} position={[0, y, 0]} castShadow>
            <boxGeometry args={[w - sideT * 2, shelfT, d - 0.02]} />
            <meshStandardMaterial color={color} roughness={0.7} emissive={emissive} />
          </mesh>
        );
      })}
      {/* a few "books" to suggest occupancy */}
      {Array.from({ length: shelves - 1 }).map((_, row) => {
        const y =
          ((row + 0.5) / (shelves - 1)) * (h - shelfT) + (h / (shelves - 1)) * 0.1;
        const bookCount = 6;
        return Array.from({ length: bookCount }).map((__, i) => {
          const bw = (w - sideT * 2) / bookCount - 0.005;
          const bh = (h / shelves) * (0.55 + ((row + i) % 3) * 0.12);
          const x = -w / 2 + sideT + bw / 2 + i * (bw + 0.005) + 0.003;
          const hue = ((row * 47 + i * 71) % 360) / 360;
          const c = `hsl(${Math.round(hue * 360)}, 35%, ${35 + ((row + i) % 4) * 8}%)`;
          return (
            <mesh key={`${row}-${i}`} position={[x, y + bh / 2 - 0.02, 0]} castShadow>
              <boxGeometry args={[bw, bh, d * 0.6]} />
              <meshStandardMaterial color={c} roughness={0.7} />
            </mesh>
          );
        });
      })}
      <SelectionShell size={size} edgeColor={edgeColor} edgeWidth={edgeWidth} />
    </group>
  );
}

// ---------- tv stand ----------
export function TvStandModel({ size, color, edgeColor, edgeWidth, emissive }: ModelProps) {
  const [w, h, d] = size;
  const topT = 0.03;
  const dark = useMemo(() => darken(color, 0.7), [color]);
  return (
    <group position={[0, -h / 2, 0]}>
      {/* base cabinet */}
      <RoundedBox
        args={[w, h - topT, d]}
        radius={0.02}
        smoothness={2}
        position={[0, (h - topT) / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.05} emissive={emissive} />
      </RoundedBox>
      {/* top */}
      <mesh position={[0, h - topT / 2, 0]} castShadow>
        <boxGeometry args={[w, topT, d]} />
        <meshStandardMaterial color={dark} roughness={0.4} emissive={emissive} />
      </mesh>
      {/* drawer seams */}
      <mesh position={[0, (h - topT) / 2, d / 2 + 0.001]}>
        <boxGeometry args={[w * 0.98, h * 0.04, 0.005]} />
        <meshStandardMaterial color={dark} />
      </mesh>
      <SelectionShell size={size} edgeColor={edgeColor} edgeWidth={edgeWidth} />
    </group>
  );
}

/**
 * Invisible bounding box with outline edges, used to draw selection / collision
 * indicators around the full bbox of a composed model.
 */
function SelectionShell({
  size,
  edgeColor,
  edgeWidth,
}: {
  size: [number, number, number];
  edgeColor: string;
  edgeWidth: number;
}) {
  return (
    <mesh position={[0, size[1] / 2, 0]}>
      <boxGeometry args={size} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      <Edges color={edgeColor} lineWidth={edgeWidth} />
    </mesh>
  );
}
