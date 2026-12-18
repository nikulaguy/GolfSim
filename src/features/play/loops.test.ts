import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import type { Course } from "../courses/types";
import { detectLoops, roundLayouts, teeLabel } from "./loops";

const load = (file: string): Course =>
  JSON.parse(
    readFileSync(path.resolve("public/courses", `${file}.json`), "utf-8")
  ) as Course;

const summary = (course: Course) =>
  detectLoops(course).map((l) => [l.name, l.holes.length]);

describe("detectLoops sur données réelles", () => {
  it("Bussy : deux boucles taguées", () => {
    expect(
      summary(load("golf-de-bussy-guermantes-r375467")).toSorted()
    ).toStrictEqual(
      [
        ["La Gondoire", 9],
        ["La Jonchère", 18],
      ].toSorted()
    );
  });

  it("Lésigny : quatre boucles de 9 chaînées, numérotées dans l'ordre", () => {
    const loops = detectLoops(load("golf-de-lesigny-reveillon-w28797766"));
    expect(loops.map((l) => l.holes.length)).toStrictEqual([9, 9, 9, 9]);
    for (const loop of loops) {
      expect(loop.holes.map((h) => h.ref)).toStrictEqual([
        1, 2, 3, 4, 5, 6, 7, 8, 9,
      ]);
    }
  });

  it("Disneyland : trois boucles de 9 et six combinaisons de 18", () => {
    const loops = detectLoops(load("golf-disneyland-r62114"));
    expect(loops.map((l) => l.holes.length)).toStrictEqual([9, 9, 9]);
    const combos = roundLayouts(loops).filter((r) => r.holes.length === 18);
    expect(combos).toHaveLength(6);
  });
});

describe(teeLabel, () => {
  it("traduit les couleurs OSM", () => {
    expect(teeLabel("yellow")).toBe("Jaune");
    expect(teeLabel("white;yellow")).toBe("Blanc et Jaune");
    expect(teeLabel("Pro")).toBe("Pro");
  });
});
