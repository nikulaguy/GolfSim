import { localFrame } from "./geo";
import type { ElevationGrid, LonLat } from "./types";

const CM_PER_M = 100;

/** Altitude en mètres au point donné, interpolée dans la grille, null hors grille ou si inconnue */
export const elevationAt = (
  grid: ElevationGrid,
  point: LonLat
): number | null => {
  const [x, y] = localFrame(grid.origin).toLocal(point);
  const fx = x / grid.step;
  const fy = y / grid.step;
  const c0 = Math.floor(fx);
  const r0 = Math.floor(fy);
  if (c0 < 0 || r0 < 0 || c0 + 1 >= grid.cols || r0 + 1 >= grid.rows) {
    return null;
  }
  const at = (c: number, r: number): number | null =>
    grid.values[r * grid.cols + c] ?? null;
  const corners = [
    at(c0, r0),
    at(c0 + 1, r0),
    at(c0, r0 + 1),
    at(c0 + 1, r0 + 1),
  ];
  if (corners.includes(null)) {
    return null;
  }
  const [a, b, c, d] = corners as [number, number, number, number];
  const tx = fx - c0;
  const ty = fy - r0;
  const cm = (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  return grid.base + cm / CM_PER_M;
};
