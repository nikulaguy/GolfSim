import { describe, expect, it } from "vitest";

import { clampPlaysLikeFactor } from "./settings";

describe(clampPlaysLikeFactor, () => {
  it.each([
    [1.25, 1.3],
    [-1, 0],
    [3, 2],
    [Number.NaN, 1],
    [0.5, 0.5],
  ])("%s devient %s", (input, expected) => {
    expect(clampPlaysLikeFactor(input)).toBe(expected);
  });
});
