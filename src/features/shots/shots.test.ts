import { describe, expect, it } from "vitest";

import {
  effectiveDistances,
  measuresByClub,
  median,
  suggestClub,
} from "./shots";
import type { Shot } from "./shots";

const shot = (club: Shot["club"], meters: number): Shot => ({
  id: String(Math.random()),
  roundId: null,
  holeId: null,
  club,
  from: [0, 0],
  to: [0, 0],
  meters,
  at: 0,
});

describe(median, () => {
  it("prend la valeur centrale ou la moyenne des deux centrales", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(median([])).toBeNull();
  });
});

describe(effectiveDistances, () => {
  it("garde la distance saisie sous 5 mesures, puis la médiane", () => {
    const four = measuresByClub(
      [140, 150, 160, 170].map((m) => shot("fer7", m))
    );
    expect(
      effectiveDistances([{ club: "fer7", meters: 135 }], four)
    ).toStrictEqual([{ club: "fer7", meters: 135, source: "saisie" }]);
    const five = measuresByClub(
      [140, 150, 160, 170, 155].map((m) => shot("fer7", m))
    );
    expect(
      effectiveDistances([{ club: "fer7", meters: 135 }], five)[0]
    ).toStrictEqual({
      club: "fer7",
      meters: 155,
      source: "mesurée",
    });
  });
});

describe(suggestClub, () => {
  const distances = effectiveDistances(
    [
      { club: "fer9", meters: 120 },
      { club: "fer7", meters: 140 },
      { club: "driver", meters: 210 },
    ],
    new Map()
  );

  it("choisit le plus court qui atteint la cible", () => {
    expect(suggestClub(distances, 130)?.club).toBe("fer7");
  });

  it("propose le plus long quand rien n'atteint", () => {
    expect(suggestClub(distances, 260)?.club).toBe("driver");
  });
});
