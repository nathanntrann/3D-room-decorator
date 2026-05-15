import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Grid, ContactShadows } from "@react-three/drei";
import { Suspense, useRef, type ComponentRef } from "react";
import { Room } from "./Room";
import { Furniture } from "./Furniture";
import { TransformGizmo } from "../controls/TransformGizmo";
import { MeasureOverlay } from "./MeasureOverlay";
import { useDesignStore } from "../state/designStore";
import type { Vec3 } from "../persistence/schema";
import { IconHome } from "../ui/Icons";
import { floorSizeXZ } from "./polygon";

export function SceneRoot() {
  const design = useDesignStore((s) => s.design);
  const selectedId = useDesignStore((s) => s.selectedId);
  const collidingIds = useDesignStore((s) => s.collidingIds);
  const tool = useDesignStore((s) => s.tool);
  const select = useDesignStore((s) => s.select);
  const addMeasurePoint = useDesignStore((s) => s.addMeasurePoint);
  const showGrid = useDesignStore((s) => s.viewPrefs.showGrid);

  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const [roomW, roomD] = floorSizeXZ(design.room.floor);
  const homeDist = Math.max(roomW, roomD) * 1.3 + 2;
  const initialCam: [number, number, number] = [homeDist, homeDist * 0.7, homeDist];

  const onSceneClick = (e: ThreeEvent<MouseEvent>) => {
    if (tool === "measure") {
      const p: Vec3 = [e.point.x, e.point.y, e.point.z];
      addMeasurePoint(p);
      return;
    }
    select(null);
  };

  const resetCamera = () => {
    const ctl = controlsRef.current;
    if (!ctl) return;
    ctl.object.position.set(initialCam[0], initialCam[1], initialCam[2]);
    ctl.target.set(0, 0, 0);
    ctl.update();
  };

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <Canvas
        shadows
        camera={{ position: initialCam, fov: 45 }}
        onPointerMissed={() => {
          if (tool === "select") select(null);
        }}
      >
        <color attach="background" args={["#1a1a1a"]} />
        <hemisphereLight args={["#dbeafe", "#1c1c1c", 0.45]} />
        <ambientLight intensity={0.25} />
        <directionalLight
          position={[6, 10, 4]}
          intensity={0.9}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0005}
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
        />
        <directionalLight position={[-6, 4, -3]} intensity={0.25} />
        {showGrid && (
          <Grid
            args={[20, 20]}
            position={[0, 0.001, 0]}
            cellColor="#2a2a2a"
            sectionColor="#4a4a4a"
            infiniteGrid
            fadeDistance={25}
          />
        )}
        <ContactShadows
          position={[0, 0.002, 0]}
          opacity={0.45}
          scale={Math.max(roomW, roomD) * 1.5}
          blur={2.5}
          far={4}
        />
        <Suspense fallback={null}>
          <Room onFloorClick={onSceneClick} />
          {design.furniture.map((f) => (
            <Furniture
              key={f.id}
              instance={f}
              selected={f.id === selectedId}
              colliding={collidingIds.has(f.id)}
              onPointerDown={(e) => {
                e.stopPropagation();
                if (tool === "measure") {
                  addMeasurePoint([e.point.x, e.point.y, e.point.z]);
                  return;
                }
                select(f.id);
              }}
            />
          ))}
          <TransformGizmo />
          <MeasureOverlay />
        </Suspense>
        <OrbitControls ref={controlsRef} makeDefault enableDamping />
      </Canvas>
      <button
        className="ghost camera-home"
        title="Reset camera"
        aria-label="Reset camera"
        onClick={resetCamera}
      >
        <IconHome />
      </button>
    </div>
  );
}
