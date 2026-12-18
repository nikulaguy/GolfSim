import { describe, expect, it } from "vitest";

import { tileOrigin, tilesForBbox } from "./tiles";

describe(tilesForBbox, () => {
  it("couvre l'emprise par des tuiles contiguës", () => {
    const tiles = tilesForBbox([2.69, 48.84, 2.7, 48.85]);
    const xs = new Set(tiles.map((t) => t.x));
    const ys = new Set(tiles.map((t) => t.y));
    expect(tiles).toHaveLength(xs.size * ys.size);
    const [west, north] = tileOrigin({
      x: Math.min(...xs),
      y: Math.min(...ys),
      z: 18,
    });
    expect(west).toBeLessThanOrEqual(2.69);
    expect(north).toBeGreaterThanOrEqual(48.85);
  });
});
