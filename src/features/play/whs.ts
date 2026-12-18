/**
 * Différentiel et index estimés, selon les Règles de handicap WHS (règles 3.1, 5.1a, 5.2a).
 * Estimation personnelle : jamais présentée comme l'index officiel FFGolf (F13 RG1).
 */

const STANDARD_SLOPE = 113;
/** Plafond par trou sans index établi : par + 5 (règle 3.1b) */
const NO_INDEX_MAX_OVER_PAR = 5;
/** Double bogey net : par + 2 + coups reçus (règle 3.1a) */
const NET_DOUBLE_BOGEY = 2;
export const MAX_RECENT_SCORES = 20;

export interface AdjustableHole {
  par: number;
  strokes: number;
  /** Coups reçus sur le trou, null si le joueur n'a pas d'index */
  received: number | null;
}

/** Score brut ajusté : chaque trou plafonné au double bogey net */
export const adjustedGrossScore = (holes: AdjustableHole[]): number => {
  let total = 0;
  for (const { par, strokes, received } of holes) {
    const cap =
      received === null
        ? par + NO_INDEX_MAX_OVER_PAR
        : par + NET_DOUBLE_BOGEY + received;
    total += Math.min(strokes, cap);
  }
  return total;
};

const roundTenth = (value: number): number => Math.round(value * 10) / 10;

/** Différentiel = 113 / Slope × (score ajusté − SSS − PCC), arrondi au dixième */
export const scoreDifferential = (
  adjustedGross: number,
  courseRating: number,
  slope: number,
  pcc = 0
): number =>
  roundTenth((STANDARD_SLOPE / slope) * (adjustedGross - courseRating - pcc));

/** Nombre de meilleurs différentiels retenus et ajustement, selon le nombre de scores (règle 5.2a) */
const SELECTION: Record<number, [count: number, adjustment: number]> = {
  3: [1, -2],
  4: [1, -1],
  5: [1, 0],
  6: [2, -1],
  7: [2, 0],
  8: [2, 0],
  9: [3, 0],
  10: [3, 0],
  11: [3, 0],
  12: [4, 0],
  13: [4, 0],
  14: [4, 0],
  15: [5, 0],
  16: [5, 0],
  17: [6, 0],
  18: [6, 0],
  19: [7, 0],
  20: [8, 0],
};

export interface IndexEstimate {
  value: number;
  /** Différentiels pris en compte, du plus récent au plus ancien */
  used: number;
  counted: number;
}

/**
 * Index estimé à partir des différentiels, du plus récent au plus ancien.
 * Null sous 3 scores. Arrondi au dixième, plafonné à 54.
 */
export const estimateIndex = (
  differentials: number[]
): IndexEstimate | null => {
  const recent = differentials.slice(0, MAX_RECENT_SCORES);
  const rule = SELECTION[recent.length];
  if (!rule) {
    return null;
  }
  const [count, adjustment] = rule;
  const best = recent.toSorted((a, b) => a - b).slice(0, count);
  const average = best.reduce((sum, d) => sum + d, 0) / count;
  return {
    value: Math.min(54, roundTenth(average + adjustment)),
    used: recent.length,
    counted: count,
  };
};
