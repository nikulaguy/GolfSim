import { describe, expect, it } from "vitest";

import {
  greenInRegulation,
  playingHandicap,
  roundTotals,
  stablefordPoints,
  strokesReceived,
} from "./scoring";

describe(playingHandicap, () => {
  it("applique la formule WHS sur 18 trous", () => {
    // 18,4 × 125 / 113 + (71,2 − 72) = 19,55 → 20
    expect(
      playingHandicap(
        { index: 18.4, slope: 125, courseRating: 71.2, par: 72 },
        18
      )
    ).toBe(20);
  });

  it("divise l'index par deux sur 9 trous", () => {
    // 9,2 × 125 / 113 + (35,6 − 36) = 9,78 → 10
    expect(
      playingHandicap(
        { index: 18.4, slope: 125, courseRating: 35.6, par: 36 },
        9
      )
    ).toBe(10);
  });
});

describe(strokesReceived, () => {
  const holes = Array.from({ length: 18 }, (_, i) => ({
    par: 4,
    handicap: i + 1,
  }));

  it("répartit les coups selon le handicap des trous", () => {
    const received = strokesReceived(holes, 20) as number[];
    expect(received.slice(0, 2)).toStrictEqual([2, 2]);
    expect(received.slice(2)).toStrictEqual(
      Array.from({ length: 16 }, () => 1)
    );
  });

  it("rend les coups sur les trous les plus faciles pour un handicap négatif", () => {
    const received = strokesReceived(holes, -2) as number[];
    expect(received.at(-1)).toBe(-1);
    expect(received.at(-2)).toBe(-1);
    expect(received.at(0)).toBe(0);
  });

  it("retourne null si un handicap de trou manque", () => {
    expect(strokesReceived([{ par: 4, handicap: null }], 10)).toBeNull();
  });
});

describe("stableford et GIR", () => {
  it("compte les points", () => {
    expect(stablefordPoints(4, 5, 1)).toBe(2);
    expect(stablefordPoints(4, 9, 1)).toBe(0);
    expect(stablefordPoints(5, 4, 0)).toBe(3);
  });

  it("détecte le green en régulation", () => {
    expect(greenInRegulation(4, { strokes: 4, putts: 2 })).toBeTruthy();
    expect(greenInRegulation(4, { strokes: 5, putts: 2 })).toBeFalsy();
    expect(greenInRegulation(4, { strokes: 5 })).toBeNull();
  });
});

describe(roundTotals, () => {
  it("additionne les trous joués", () => {
    const totals = roundTotals(
      [
        {
          par: 4,
          handicap: 1,
          score: { strokes: 5, putts: 2, fairway: "center" },
        },
        { par: 3, handicap: 2, score: { strokes: 3, putts: 1 } },
        { par: 5, handicap: 3 },
      ],
      [1, 0, 0]
    );
    expect(totals).toMatchObject({
      played: 2,
      strokes: 8,
      toPar: 1,
      putts: 3,
      stableford: 4,
      net: 7,
    });
    expect(totals.fairways).toStrictEqual({ hit: 1, total: 1 });
  });

  it("ne calcule ni écart au par ni stableford si un par manque", () => {
    const totals = roundTotals(
      [{ par: null, handicap: 1, score: { strokes: 5 } }],
      [0]
    );
    expect(totals.toPar).toBeNull();
    expect(totals.stableford).toBeNull();
  });
});
