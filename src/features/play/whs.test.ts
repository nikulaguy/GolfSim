import { describe, expect, it } from "vitest";

import { adjustedGrossScore, estimateIndex, scoreDifferential } from "./whs";

describe(adjustedGrossScore, () => {
  it("plafonne chaque trou au double bogey net", () => {
    expect(
      adjustedGrossScore([
        { par: 4, strokes: 9, received: 1 },
        { par: 3, strokes: 4, received: 0 },
      ])
    ).toBe(7 + 4);
  });

  it("plafonne à par + 5 sans index", () => {
    expect(adjustedGrossScore([{ par: 4, strokes: 11, received: null }])).toBe(
      9
    );
  });
});

describe(scoreDifferential, () => {
  it("applique 113 / Slope × (score − SSS)", () => {
    // 113 / 128 × (90 − 71,4) = 16,42 → 16,4
    expect(scoreDifferential(90, 71.4, 128)).toBe(16.4);
  });
});

describe(estimateIndex, () => {
  it("retourne null sous 3 scores", () => {
    expect(estimateIndex([10, 12])).toBeNull();
  });

  it("retient le meilleur moins 2 avec 3 scores", () => {
    expect(estimateIndex([15, 12.3, 18])?.value).toBe(10.3);
  });

  it("fait la moyenne des 8 meilleurs sur les 20 derniers", () => {
    const diffs = [
      ...Array.from({ length: 8 }, () => 10),
      ...Array.from({ length: 12 }, () => 20),
      1,
      1,
    ];
    expect(estimateIndex(diffs)).toStrictEqual({
      value: 10,
      used: 20,
      counted: 8,
    });
  });
});
