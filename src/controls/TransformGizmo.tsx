import { useEffect, useRef, useState } from "react";
import { TransformControls } from "@react-three/drei";
import type { Object3D } from "three";
import { useThree } from "@react-three/fiber";
import { useDesignStore } from "../state/designStore";
import {
  clampToRoom,
  findCollisions,
  snapToNeighbors,
  snapToWalls,
} from "../scene/collision";
import type { Design, Vec3 } from "../persistence/schema";
import { resolveInstance } from "../catalog/catalog";

export function TransformGizmo() {
  const selectedId = useDesignStore((s) => s.selectedId);
  const design = useDesignStore((s) => s.design);
  const transformMode = useDesignStore((s) => s.transformMode);
  const snapEnabled = useDesignStore((s) => s.viewPrefs.snapEnabled);
  const updateFurnitureLive = useDesignStore((s) => s.updateFurnitureLive);
  const pushHistorySnapshot = useDesignStore((s) => s.pushHistorySnapshot);
  const setCollidingIds = useDesignStore((s) => s.setCollidingIds);
  const tool = useDesignStore((s) => s.tool);

  const { scene } = useThree();
  // Target lives in state so updating it triggers a re-render — otherwise the
  // first render after a selection change returns null (no gizmo at all).
  const [target, setTarget] = useState<Object3D | null>(null);
  const dragSnapshotRef = useRef<Design | null>(null);

  useEffect(() => {
    if (!selectedId) {
      setTarget(null);
      return;
    }
    // Furniture meshes mount on the same commit. getObjectByName traverses the
    // whole scene graph each call so this is reliable.
    const obj = scene.getObjectByName(`furniture:${selectedId}`) ?? null;
    setTarget(obj);
    return () => {
      // If selection changes mid-drag, drop any stale snapshot so the next
      // mouseUp doesn't push history for an unrelated piece.
      dragSnapshotRef.current = null;
    };
  }, [selectedId, scene, design.furniture]);

  if (!selectedId || tool !== "select" || !target) return null;

  const selected = design.furniture.find((f) => f.id === selectedId);
  if (!selected) return null;
  const item = resolveInstance(selected);
  const restingY = item ? item.size[1] / 2 : selected.position[1];

  return (
    <TransformControls
      object={target}
      mode={transformMode}
      showY={transformMode === "rotate"}
      showX={transformMode === "translate"}
      showZ={transformMode === "translate"}
      onMouseDown={() => {
        dragSnapshotRef.current = useDesignStore.getState().design;
      }}
      onMouseUp={() => {
        const snap = dragSnapshotRef.current;
        dragSnapshotRef.current = null;
        if (snap) pushHistorySnapshot(snap);
        setCollidingIds(new Set());
      }}
      onObjectChange={() => {
        const obj = target;
        if (!obj) return;
        const state = useDesignStore.getState();
        const current = state.design.furniture.find((f) => f.id === selectedId);
        if (!current) return;
        const others = state.design.furniture;
        if (transformMode === "rotate") {
          const rotationY = obj.rotation.y;
          let next: Vec3 = [obj.position.x, restingY, obj.position.z];
          const candidate = { ...current, rotationY };
          next = clampToRoom(next, candidate, state.design.room.floor);
          obj.position.set(next[0], next[1], next[2]);
          const colliding = findCollisions(
            { ...candidate, position: next },
            others,
          );
          updateFurnitureLive(selectedId, { position: next, rotationY });
          setCollidingIds(
            new Set(colliding.length ? [selectedId, ...colliding] : []),
          );
          return;
        }
        let next: Vec3 = [obj.position.x, restingY, obj.position.z];
        next = clampToRoom(next, current, state.design.room.floor);
        if (snapEnabled) {
          next = snapToWalls(next, current, state.design.room.floor);
          next = snapToNeighbors(next, current, others);
        }
        obj.position.set(next[0], next[1], next[2]);
        const colliding = findCollisions(
          { ...current, position: next },
          others,
        );
        updateFurnitureLive(selectedId, { position: next });
        setCollidingIds(
          new Set(colliding.length ? [selectedId, ...colliding] : []),
        );
      }}
    />
  );
}
