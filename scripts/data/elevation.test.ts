import { describe, expect, it } from "vitest";

import { localFrame } from "../../src/features/courses/geo.ts";
import type { LonLat, Ring } from "../../src/features/courses/types.ts";
import { buildGrid, greenSlope } from "./elevation.ts";

const center: LonLat = [2.7, 48.8];
const frame = localFrame(center);
const outline: Ring = [
  frame.toLonLat([-15, -15]),
  frame.toLonLat([15, -15]),
  frame.toLonLat([15, 15]),
  frame.toLonLat([-15, 15]),
  frame.toLonLat([-15, -15]),
];

/** Plan qui descend vers l'est à 2 % */
const eastSlope = (p: LonLat): number => 100 - 0.02 * frame.toLocal(p)[0];
/** Plan qui monte vers le nord à 10 % */
const northRamp = (p: LonLat): number => 50 + 0.1 * frame.toLocal(p)[1];

describe("altitude", () => {
  it("retrouve la pente d'un plan qui descend vers l'est à 2 %", () => {
    const slope = greenSlope(eastSlope, outline, center);
    expect(slope?.percent).toBeCloseTo(2, 1);
    expect(slope?.downhillAzimuth).toBe(90);
  });

  it("construit une grille en centimètres au-dessus de la base", () => {
    const grid = buildGrid(northRamp, outline, 10, 0);
    expect(grid.cols).toBe(4);
    expect(grid.rows).toBe(4);
    expect(grid.base).toBe(48);
    // Première ligne au sud (y = -15 m → 48,5 m), dernière au nord (y = +15 m → 51,5 m)
    expect(grid.values[0]).toBe(50);
    expect(grid.values.at(-1)).toBe(350);
  });
});
