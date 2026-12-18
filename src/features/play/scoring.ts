/** Calculs de score : coups reçus WHS, stableford, GIR, totaux (F10, F11) */

export interface HoleScore {
  strokes: number;
  putts?: number;
  /** Fairway touché, sans objet sur un par 3 */
  fairway?: "left" | "center" | "right";
  penalties?: number;
  bunkers?: number;
}

export interface PlayedHole {
  par: number | null;
  /** Handicap du trou (stroke index) sur 18 */
  handicap: number | null;
  score?: HoleScore;
}

export interface HandicapInput {
  index: number;
  slope: number;
  /** SSS (Course Rating) du parcours joué */
  courseRating: number;
  /** Par total du parcours joué */
  par: number;
}

const STANDARD_SLOPE = 113;

/**
 * Handicap de jeu WHS : index × Slope / 113 + (SSS − par), arrondi.
 * Sur 9 trous, l'index est divisé par deux et SSS et par sont ceux des 9 trous.
 */
export const playingHandicap = (
  { index, slope, courseRating, par }: HandicapInput,
  holeCount: number
): number => {
  const effectiveIndex = holeCount <= 9 ? index / 2 : index;
  return Math.round(
    (effectiveIndex * slope) / STANDARD_SLOPE + (courseRating - par)
  );
};

/**
 * Coups reçus par trou, répartis selon le handicap des trous joués.
 * Retourne null si un handicap de trou manque.
 */
export const strokesReceived = (
  holes: PlayedHole[],
  handicap: number
): number[] | null => {
  if (holes.some((h) => h.handicap === null)) {
    return null;
  }
  const n = holes.length;
  // Rang de difficulté parmi les trous joués (1 = plus difficile)
  const order = holes
    .map((h, i) => ({ i, hcp: h.handicap as number }))
    .toSorted((a, b) => a.hcp - b.hcp);
  const rank = Array.from({ length: n }, () => 0);
  for (const [position, { i }] of order.entries()) {
    rank[i] = position + 1;
  }
  const sign = handicap < 0 ? -1 : 1;
  const absolute = Math.abs(handicap);
  const base = Math.floor(absolute / n);
  const extra = absolute % n;
  // Handicap positif : les coups supplémentaires vont aux trous les plus difficiles ; négatif : aux plus faciles
  return rank.map((r) => {
    const gets = sign > 0 ? r <= extra : r > n - extra;
    const value = base + (gets ? 1 : 0);
    return value === 0 ? 0 : sign * value;
  });
};

/** Points stableford d'un trou : 2 + par + coups reçus − coups joués, minimum 0 */
export const stablefordPoints = (
  par: number,
  strokes: number,
  received: number
): number => Math.max(0, 2 + par + received - strokes);

/** Green en régulation : green atteint en par − 2 coups au plus */
export const greenInRegulation = (
  par: number,
  score: HoleScore
): boolean | null =>
  score.putts === undefined ? null : score.strokes - score.putts <= par - 2;

export interface RoundTotals {
  played: number;
  strokes: number;
  /** Écart au par sur les trous joués dont le par est connu */
  toPar: number | null;
  putts: number | null;
  fairways: { hit: number; total: number };
  gir: { hit: number; total: number };
  penalties: number;
  stableford: number | null;
  net: number | null;
}

const tally = (
  counter: { hit: number; total: number },
  hit: boolean | null
): void => {
  if (hit !== null) {
    counter.total += 1;
    counter.hit += hit ? 1 : 0;
  }
};

const receivedOnPlayed = (holes: PlayedHole[], received: number[]): number => {
  let total = 0;
  for (const [i, hole] of holes.entries()) {
    total += hole.score ? (received[i] ?? 0) : 0;
  }
  return total;
};

export const roundTotals = (
  holes: PlayedHole[],
  received: number[] | null
): RoundTotals => {
  const played = holes.filter((h) => h.score);
  let strokes = 0;
  let putts = 0;
  let puttsKnown = true;
  let penalties = 0;
  let toPar = 0;
  let parKnown = true;
  let stableford = 0;
  let stablefordKnown = received !== null;
  const fairways = { hit: 0, total: 0 };
  const gir = { hit: 0, total: 0 };
  for (const [i, hole] of holes.entries()) {
    const { score } = hole;
    if (!score) {
      continue;
    }
    strokes += score.strokes;
    penalties += score.penalties ?? 0;
    if (score.putts === undefined) {
      puttsKnown = false;
    } else {
      putts += score.putts;
    }
    if (hole.par === null) {
      parKnown = false;
      stablefordKnown = false;
      continue;
    }
    toPar += score.strokes - hole.par;
    tally(
      fairways,
      hole.par > 3 && score.fairway ? score.fairway === "center" : null
    );
    tally(gir, greenInRegulation(hole.par, score));
    if (received && stablefordKnown) {
      stableford += stablefordPoints(hole.par, score.strokes, received[i] ?? 0);
    }
  }
  const totalReceived = received ? receivedOnPlayed(holes, received) : null;
  return {
    played: played.length,
    strokes,
    toPar: parKnown ? toPar : null,
    putts: puttsKnown && played.length > 0 ? putts : null,
    fairways,
    gir,
    penalties,
    stableford: stablefordKnown && played.length > 0 ? stableford : null,
    net: totalReceived === null ? null : strokes - totalReceived,
  };
};
