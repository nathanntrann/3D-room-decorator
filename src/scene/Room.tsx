import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useDesignStore } from "../state/designStore";
import type { ThreeEvent } from "@react-three/fiber";
import { useFrame } from "@react-three/fiber";
import { ensureCCW } from "./polygon";

interface RoomProps {
  onFloorClick?: (e: ThreeEvent<MouseEvent>) => void;
}

interface WallSpec {
  key: string;
  pos: [number, number, number];
  size: [number, number, number];
  /** Outward-facing normal in world space (xz). */
  normal: [number, number];
  /** Wall midpoint in world xz (used for camera dot product). */
  mid: [number, number];
}

/**
 * Procedural room: extruded polygon floor + per-edge walls. Floor at y = 0.
 * Walls whose outward normal points roughly toward the camera fade out so the
 * user can see into the room. Recomputed every frame against the live camera
 * — works for any polygon shape and any orbit angle.
 */
export function Room({ onFloorClick }: RoomProps) {
  const floor = useDesignStore((s) => s.design.room.floor);
  const height = useDesignStore((s) => s.design.room.height);

  const ccw = useMemo(() => ensureCCW(floor), [floor]);

  const floorGeom = useMemo(() => {
    const shape = new THREE.Shape();
    // The mesh is rotated -π/2 around X, which maps Shape's local (x, y, 0)
    // to world (x, 0, -y). To keep the floor aligned with the walls (which use
    // raw [x, z] coords), feed the Shape -z so it cancels out the rotation.
    shape.moveTo(ccw[0][0], -ccw[0][1]);
    for (let i = 1; i < ccw.length; i++) shape.lineTo(ccw[i][0], -ccw[i][1]);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, [ccw]);

  const wallThickness = 0.08;
  const wallColor = "#e8e3d8";

  const walls: WallSpec[] = useMemo(() => {
    const out: WallSpec[] = [];
    for (let i = 0; i < ccw.length; i++) {
      const [ax, az] = ccw[i];
      const [bx, bz] = ccw[(i + 1) % ccw.length];
      const midX = (ax + bx) / 2;
      const midZ = (az + bz) / 2;
      const isHoriz = Math.abs(az - bz) < 1e-4;
      // For our signed area convention (positive=CCW in XZ with our shape→world
      // mapping), the outward normal of edge a→b is (ez, -ex).
      const ex = bx - ax;
      const ez = bz - az;
      const len = Math.hypot(ex, ez) || 1;
      const nx = ez / len;
      const nz = -ex / len;
      const edgeLen = len;
      // Extend each wall slightly past the corner on both ends so adjacent
      // walls visibly overlap and the corners always seal regardless of which
      // edge belongs to the "inside" of the join.
      const fullLen = edgeLen + wallThickness * 2;
      if (isHoriz) {
        out.push({
          key: `w${i}`,
          pos: [midX, height / 2, midZ + (nz * wallThickness) / 2],
          size: [fullLen, height, wallThickness],
          normal: [nx, nz],
          mid: [midX, midZ],
        });
      } else {
        out.push({
          key: `w${i}`,
          pos: [midX + (nx * wallThickness) / 2, height / 2, midZ],
          size: [wallThickness, height, fullLen],
          normal: [nx, nz],
          mid: [midX, midZ],
        });
      }
    }
    return out;
  }, [ccw, height]);

  return (
    <group>
      {/* Floor — geometry already in XZ plane (we used the Shape's xy as xz). */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
        onPointerDown={onFloorClick}
        name="floor"
        geometry={floorGeom}
      >
        <meshStandardMaterial color="#c9b89a" side={THREE.DoubleSide} />
      </mesh>

      {walls.map((w) => (
        <Wall key={w.key} spec={w} color={wallColor} />
      ))}
    </group>
  );
}

const OPAQUE = 1.0;
const SEE_THROUGH = 0.08;

function Wall({ spec, color }: { spec: WallSpec; color: string }) {
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state) => {
    const mat = matRef.current;
    if (!mat) return;
    // Wall is "between camera and room" when the outward normal points the
    // same way as (cameraPos - wallMid). Fade those walls out smoothly.
    const cam = state.camera;
    const dx = cam.position.x - spec.mid[0];
    const dz = cam.position.z - spec.mid[1];
    const dotN = dx * spec.normal[0] + dz * spec.normal[1];
    // Smooth band so the transition isn't a hard pop as you orbit.
    const t = Math.max(0, Math.min(1, dotN / 0.5));
    const target = OPAQUE * (1 - t) + SEE_THROUGH * t;
    // Tiny easing toward target to avoid micro-jitter when stationary.
    mat.opacity = mat.opacity + (target - mat.opacity) * 0.4;
    mat.transparent = mat.opacity < 0.99;
    mat.depthWrite = mat.opacity > 0.5;
  });

  return (
    <mesh position={spec.pos} receiveShadow>
      <boxGeometry args={spec.size} />
      <meshStandardMaterial
        ref={matRef}
        color={color}
        transparent
        opacity={OPAQUE}
      />
    </mesh>
  );
}
