import { describe, expect, it } from "vitest";

import { idEditorUrl, missingData } from "./contribution";
import type { Course, Hole } from "./types";

const hole = (
  ref: number | null,
  greenId: string | null,
  teeIds: string[],
  par: number | null = 4
): Hole => ({
  id: `h${ref}`,
  ref,
  par,
  handicap: null,
  line: [],
  length: 0,
  greenId,
  teeIds,
  hazardIds: [],
});

describe("contribution OSM", () => {
  it("liste les trous sans green, sans départ ou sans tags", () => {
    const course = {
      holes: [
        hole(1, "g1", ["t1"]),
        hole(2, null, []),
        hole(null, null, ["t3"], null),
      ],
      hazards: [],
    } as unknown as Course;
    expect(missingData(course)).toStrictEqual({
      holesWithoutGreen: ["2", "ligne 3 sans numéro"],
      holesWithoutTee: ["2"],
      holesWithoutTags: ["ligne 3 sans numéro"],
      hazardCount: 0,
    });
  });

  it("centre l'éditeur iD sur le golf", () => {
    expect(idEditorUrl({ center: [2.939401, 48.84347] })).toBe(
      "https://www.openstreetmap.org/edit?editor=id#map=17/48.84347/2.93940"
    );
  });
});
