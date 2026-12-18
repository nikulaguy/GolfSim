import { describe, expect, it } from "vitest";

import {
  calibrate,
  estimateBall,
  isReliable,
  LEVER_RATIO,
  range,
} from "./ballFlight";

describe("estimations de balle", () => {
  it("applique le rapport de levier, le smash et le carry du tableau", () => {
    const estimate = estimateBall(10, "driver");
    expect(estimate?.clubSpeed).toBeCloseTo(10 * LEVER_RATIO, 5);
    expect(estimate?.ballSpeed).toBeCloseTo(10 * LEVER_RATIO * 1.48, 5);
    // 167 mph de balle donnent 275 yards de carry dans le tableau TrackMan
    expect(
      estimateBall((167 * 0.44704) / 1.48 / LEVER_RATIO, "driver")?.carry
    ).toBeCloseTo(275 * 0.9144, 1);
  });

  it("ne donne rien sans modèle pour le club", () => {
    expect(estimateBall(10, "lw")).toBeNull();
  });

  it("calibre sur la médiane et masque si l'écart est trop grand", () => {
    const good = calibrate([
      { estimated: 100, observed: 120 },
      { estimated: 150, observed: 175 },
      { estimated: 200, observed: 245 },
    ]);
    expect(good.factor).toBeCloseTo(1.2, 5);
    expect(isReliable(good)).toBeTruthy();
    const bad = calibrate([
      { estimated: 100, observed: 60 },
      { estimated: 100, observed: 140 },
    ]);
    expect(isReliable(bad)).toBeFalsy();
  });

  it("élargit la fourchette sans calibration", () => {
    expect(range(100, false).map(Math.round)).toStrictEqual([80, 120]);
    expect(range(100, true).map(Math.round)).toStrictEqual([90, 110]);
  });
});

describe("calibration hors limites", () => {
  it("masque les estimations si le coefficient est aberrant", () => {
    expect(
      isReliable(calibrate([{ estimated: 10, observed: 140 }]))
    ).toBeFalsy();
  });
});
