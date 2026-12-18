import { describe, expect, it } from "vitest";

import {
  bearing,
  distance,
  distanceToLine,
  distanceToRing,
  lineLength,
  pointAlong,
  pointInRing,
  ringCentroid,
} from "./geo";
import type { LonLat, Ring } from "./types";

// Un degré de latitude vaut environ 111,2 km
const NORTH_100M: LonLat = [2.7, 48.8 + 100 / 111_195];
const ORIGIN: LonLat = [2.7, 48.8];

const square = (size: number): Ring => {
  const d = size / 111_195;
  const dLon = d / Math.cos((48.8 * Math.PI) / 180);
  return [
    [2.7, 48.8],
    [2.7 + dLon, 48.8],
    [2.7 + dLon, 48.8 + d],
    [2.7, 48.8 + d],
    [2.7, 48.8],
  ];
};

describe("géométrie", () => {
  it("mesure 100 m vers le nord avec un cap de 0°", () => {
    expect(distance(ORIGIN, NORTH_100M)).toBeCloseTo(100, 0);
    expect(bearing(ORIGIN, NORTH_100M)).toBeCloseTo(0, 3);
  });

  it("teste l'appartenance à un polygone et calcule son centre", () => {
    const ring = square(20);
    const [cLon, cLat] = ringCentroid(ring);
    expect(pointInRing([cLon, cLat], ring)).toBeTruthy();
    expect(pointInRing(NORTH_100M, ring)).toBeFalsy();
    expect(distance([cLon, cLat], ORIGIN)).toBeCloseTo(Math.hypot(10, 10), 0);
  });

  it("mesure la distance à une ligne et à une surface", () => {
    const ring = square(20);
    expect(distanceToRing(ringCentroid(ring), ring)).toBe(0);
    expect(distanceToRing(NORTH_100M, ring)).toBeCloseTo(80, 0);
    expect(distanceToLine(NORTH_100M, [ORIGIN, [2.71, 48.8]])).toBeCloseTo(
      100,
      0
    );
  });

  it("parcourt une ligne", () => {
    const line: LonLat[] = [ORIGIN, NORTH_100M];
    expect(lineLength(line)).toBeCloseTo(100, 0);
    expect(distance(pointAlong(line, 40), ORIGIN)).toBeCloseTo(40, 0);
    expect(pointAlong(line, 500)).toStrictEqual(NORTH_100M);
  });
});
