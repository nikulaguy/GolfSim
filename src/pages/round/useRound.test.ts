import { describe, expect, it } from "vitest";

import type { Course } from "../../features/courses/types";
import type { Round } from "../../features/play/round";
import { buildRoundView } from "./useRound";

const PARS = [4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4];
const STROKES = [5, 4, 3, 6, 5, 4, 4, 7, 5, 4, 5, 3, 6, 4, 6, 3, 5, 5];

const course = {
  id: "c",
  name: "Test",
  holes: [],
  greens: [],
  tees: [],
  hazards: [],
  fairways: [],
} as unknown as Course;

const round: Round = {
  id: "r",
  courseId: "c",
  courseName: "Test",
  layoutLabel: "18 trous, score seul",
  holeIds: PARS.map((_, i) => `trou-${i + 1}`),
  tee: null,
  format: "stableford",
  index: 18.4,
  slope: 125,
  courseRating: 71.2,
  status: "active",
  startedAt: 0,
  current: 0,
  scores: Object.fromEntries(
    STROKES.map((strokes, i) => [`trou-${i + 1}`, { strokes, putts: 2 }])
  ),
};

const setup = {
  courseId: "c",
  holes: Object.fromEntries(
    PARS.map((par, i) => [`trou-${i + 1}`, { par, handicap: i + 1 }])
  ),
  ratings: {},
};

describe(buildRoundView, () => {
  it("donne les mêmes totaux qu'une carte papier sur 18 trous saisis sans GPS (F10 CA)", () => {
    const view = buildRoundView(round, course, setup);
    // Handicap de jeu : 18,4 × 125 / 113 + (71,2 − 72) = 19,55 → 20 ; 2 coups reçus sur les trous 1 et 2
    expect(view.playingHandicap).toBe(20);
    expect(view.totals).toMatchObject({
      played: 18,
      strokes: 84,
      toPar: 12,
      putts: 36,
      net: 64,
    });
    // Stableford : 2 × 18 + par 72 + 20 reçus − 84 coups = 44, aucun trou à 0 point
    expect(view.totals.stableford).toBe(44);
  });

  it("ne calcule ni net ni stableford sans index", () => {
    const view = buildRoundView({ ...round, index: null }, course, setup);
    expect(view.playingHandicap).toBeNull();
    expect(view.totals.net).toBeNull();
  });
});
