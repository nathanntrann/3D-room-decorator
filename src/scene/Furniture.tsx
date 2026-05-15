import { useMemo } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import type { FurnitureInstance } from "../persistence/schema";
import { resolveInstance, type ModelKind } from "../catalog/catalog";
import {
  ArmchairModel,
  BedModel,
  BookshelfModel,
  BoxModel,
  ChairModel,
  CoffeeTableModel,
  DiningTableModel,
  SofaModel,
  TvStandModel,
  type ModelProps,
} from "./models";

interface FurnitureProps {
  instance: FurnitureInstance;
  selected: boolean;
  colliding: boolean;
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void;
}

function modelFor(kind: ModelKind): (p: ModelProps) => JSX.Element {
  switch (kind) {
    case "sofa":
      return SofaModel;
    case "armchair":
      return ArmchairModel;
    case "coffee-table":
      return CoffeeTableModel;
    case "dining-table":
      return DiningTableModel;
    case "chair":
      return ChairModel;
    case "bed":
      return BedModel;
    case "bookshelf":
      return BookshelfModel;
    case "tv-stand":
      return TvStandModel;
    case "box":
    default:
      return BoxModel;
  }
}

export function Furniture({ instance, selected, colliding, onPointerDown }: FurnitureProps) {
  const item = useMemo(
    () => resolveInstance(instance),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [instance.catalogId, instance.sizeOverride, instance.colorOverride],
  );
  if (!item) return null;

  const edgeColor = colliding ? "#ff4d4d" : selected ? "#f7a52d" : "#222";
  const edgeWidth = selected || colliding ? 2 : 1;
  const emissive = colliding ? "#330000" : "#000000";
  const Model = modelFor(item.model);

  return (
    <group
      position={instance.position}
      rotation={[0, instance.rotationY, 0]}
      onPointerDown={onPointerDown}
      name={`furniture:${instance.id}`}
    >
      <Model
        size={item.size}
        color={item.color}
        edgeColor={edgeColor}
        edgeWidth={edgeWidth}
        emissive={emissive}
      />
    </group>
  );
}
