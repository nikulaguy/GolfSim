import { describe, expect, it } from "vitest";

import { elevationAt } from "./elevation";
import { localFrame } from "./geo";
import type { ElevationGrid } from "./types";

const grid: ElevationGrid = {
  origin: [2.7, 48.8],
  step: 10,
  cols: 2,
  rows: 2,
  base: 100,
  values: [0, 100, 200, 300],
};
const frame = localFrame(grid.origin);

describe(elevationAt, () => {
  it("interpole entre les nœuds de la grille", () => {
    expect(elevationAt(grid, frame.toLonLat([5, 0]))).toBeCloseTo(100.5, 5);
    expect(elevationAt(grid, frame.toLonLat([0, 5]))).toBeCloseTo(101, 5);
  });

  it("renvoie null hors grille ou si une valeur manque", () => {
    expect(elevationAt(grid, frame.toLonLat([-1, 0]))).toBeNull();
    expect(
      elevationAt(
        { ...grid, values: [0, 100, 200, null] },
        frame.toLonLat([9, 9])
      )
    ).toBeNull();
  });
});
