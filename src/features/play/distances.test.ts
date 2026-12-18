import { describe, expect, it } from "vitest";

import { localFrame } from "../courses/geo";
import type { Green, Hazard, Hole, LonLat } from "../courses/types";
import { elevationInfo, greenDistances, hazardDistances } from "./distances";

const origin: LonLat = [2.6, 48.8];
const frame = localFrame(origin);
const at = (x: number, y: number): LonLat => frame.toLonLat([x, y]);
const square = (cx: number, cy: number, half: number) => [
  at(cx - half, cy - half),
  at(cx + half, cy - half),
  at(cx + half, cy + half),
  at(cx - half, cy + half),
  at(cx - half, cy - half),
];

const green: Green = {
  id: "g",
  center: at(0, 150),
  outline: square(0, 150, 10),
  elevation: 103,
};
const hole: Hole = {
  id: "h",
  ref: 1,
  par: 4,
  handicap: 1,
  line: [at(0, 0), at(0, 150)],
  length: 150,
  greenId: "g",
  teeIds: [],
  hazardIds: [],
};

describe(greenDistances, () => {
  it("donne avant, centre et arrière sur l'axe joueur vers centre", () => {
    const d = greenDistances(origin, hole, green);
    expect(d.center).toBeCloseTo(150, 0);
    expect(d.front).toBeCloseTo(140, 0);
    expect(d.back).toBeCloseTo(160, 0);
  });

  it("retombe sur le bout de ligne sans green", () => {
    expect(greenDistances(origin, hole, undefined)).toMatchObject({
      front: null,
      back: null,
    });
  });
});

describe(hazardDistances, () => {
  it("garde les obstacles devant, triés, avec atteindre et passer", () => {
    const hazards: Hazard[] = [
      { id: "far", kind: "water", outline: square(0, 120, 5) },
      { id: "near", kind: "bunker", outline: square(5, 80, 5) },
      { id: "behind", kind: "bunker", outline: square(0, -40, 5) },
    ];
    const result = hazardDistances(origin, green.center, hazards);
    expect(result.map((h) => h.id)).toStrictEqual(["near", "far"]);
    expect(result[1]?.reach).toBeCloseTo(115, 0);
    expect(result[1]?.carry).toBeGreaterThan(125);
  });
});

describe(elevationInfo, () => {
  it("ajoute le dénivelé pondéré", () => {
    const corridor = {
      origin: at(-50, -50),
      step: 100,
      cols: 3,
      rows: 3,
      base: 100,
      values: Array.from({ length: 9 }, () => 0),
    };
    const info = elevationInfo(origin, { ...hole, corridor }, green, 150, 1);
    expect(info?.delta).toBeCloseTo(3, 1);
    expect(info?.playsLike).toBeCloseTo(153, 0);
  });

  it("retourne null sans altitude", () => {
    expect(elevationInfo(origin, hole, green, 150, 1)).toBeNull();
  });
});
