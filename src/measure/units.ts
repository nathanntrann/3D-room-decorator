import type { Vec3 } from "../persistence/schema";

export const M_TO_FT = 3.28084;
export const FT_TO_M = 1 / M_TO_FT;

export type Units = "m" | "ft";

export function formatLength(meters: number, units: Units): string {
  if (units === "m") return `${meters.toFixed(2)} m`;
  const totalInches = meters * M_TO_FT * 12;
  const ft = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches - ft * 12);
  if (inches === 12) return `${ft + 1}'0"`;
  return `${ft}'${inches}"`;
}

/** Convert a meter value into the user's preferred numeric unit. */
export function toDisplay(meters: number, units: Units): number {
  return units === "m" ? meters : meters * M_TO_FT;
}

/** Convert a numeric input (already in user's preferred unit) back to meters. */
export function fromDisplay(value: number, units: Units): number {
  return units === "m" ? value : value * FT_TO_M;
}

/** Short suffix string for input labels. */
export function unitSuffix(units: Units): string {
  return units === "m" ? "m" : "ft";
}

/** Sensible step value for numeric inputs in the active unit. */
export function unitStep(units: Units): number {
  return units === "m" ? 0.1 : 0.25;
}

export function distance(a: Vec3, b: Vec3): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function midpoint(a: Vec3, b: Vec3): Vec3 {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
}
