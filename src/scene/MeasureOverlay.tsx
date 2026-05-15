import { useRef } from "react";
import { Line, Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { Mesh } from "three";
import { useDesignStore } from "../state/designStore";
import { distance, formatLength, midpoint } from "../measure/units";
import type { Vec3 } from "../persistence/schema";

function RulerLine({ a, b, units }: { a: Vec3; b: Vec3; units: "m" | "ft" }) {
  return (
    <>
      <mesh position={a}>
        <sphereGeometry args={[0.04, 12, 12]} />
        <meshBasicMaterial color="#f7a52d" />
      </mesh>
      <mesh position={b}>
        <sphereGeometry args={[0.04, 12, 12]} />
        <meshBasicMaterial color="#f7a52d" />
      </mesh>
      <Line points={[a, b]} color="#f7a52d" lineWidth={2} />
      <Html position={midpoint(a, b)} center>
        <div
          style={{
            background: "rgba(20,20,20,0.85)",
            color: "#f7a52d",
            padding: "2px 6px",
            borderRadius: 4,
            fontSize: 12,
            whiteSpace: "nowrap",
            pointerEvents: "none",
          }}
        >
          {formatLength(distance(a, b), units)}
        </div>
      </Html>
    </>
  );
}

function PendingPulse({ p }: { p: Vec3 }) {
  const ref = useRef<Mesh>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.getElapsedTime();
    const s = 1 + Math.sin(t * 4) * 0.2;
    ref.current.scale.setScalar(s);
  });
  return (
    <mesh ref={ref} position={p}>
      <sphereGeometry args={[0.06, 16, 16]} />
      <meshBasicMaterial color="#f7a52d" />
    </mesh>
  );
}

export function MeasureOverlay() {
  const rulers = useDesignStore((s) => s.design.rulers);
  const pending = useDesignStore((s) => s.pendingMeasurePoint);
  const units = useDesignStore((s) => s.units);

  return (
    <group>
      {rulers.map((r) => (
        <RulerLine key={r.id} a={r.a} b={r.b} units={units} />
      ))}
      {pending && <PendingPulse p={pending} />}
    </group>
  );
}
