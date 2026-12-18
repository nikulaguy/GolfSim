import { describe, expect, it } from "vitest";

import { computeStatistics, summarizeRound } from "./stats";
import type { StatRound } from "./stats";

const round = (
  strokes: number[],
  overrides: Partial<StatRound> = {}
): StatRound => ({
  id: "r",
  courseId: "c",
  courseName: "Test",
  startedAt: 0,
  status: "finished",
  slope: 113,
  courseRating: 72,
  holes: strokes.map((s) => ({
    par: 4,
    received: 1,
    score: { strokes: s, putts: 2, fairway: "center" },
  })),
  ...overrides,
});

describe(summarizeRound, () => {
  it("calcule le différentiel sur 18 trous complets, score ajusté au double bogey net", () => {
    // 17 trous en 5, un trou en 10 ramené à 7 : 92 ; 113 / 113 × (92 − 72) = 20
    const summary = summarizeRound(
      round([...Array.from({ length: 17 }, () => 5), 10])
    );
    expect(summary.strokes).toBe(95);
    expect(summary.differential).toBe(20);
  });

  it("ne calcule pas de différentiel sur 9 trous", () => {
    const summary = summarizeRound(round(Array.from({ length: 9 }, () => 5)));
    expect(summary.differential).toBeNull();
    expect(summary.differentialReason).toBe("9 trous : non calculé");
  });
});

describe(computeStatistics, () => {
  it("agrège putts, GIR, distribution et scores par par", () => {
    const stats = computeStatistics([round([3, 4, 5, 6, 8])]);
    expect(stats.puttsPerHole).toBe(2);
    expect(stats.gir).toStrictEqual({ hit: 2, total: 5 });
    expect(stats.distribution).toMatchObject({
      birdie: 1,
      par: 1,
      bogey: 1,
      double: 1,
      triple: 1,
    });
    expect(stats.byPar).toStrictEqual([{ par: 4, average: 5.2, holes: 5 }]);
  });
});
