import type { HoleScore } from "../play/scoring";
import {
  adjustedGrossScore,
  estimateIndex,
  scoreDifferential,
} from "../play/whs";
import type { IndexEstimate } from "../play/whs";

/** Trou joué, tel qu'utilisé par les statistiques */
export interface StatHole {
  par: number | null;
  received: number | null;
  score?: HoleScore;
}

/** Partie terminée ou abandonnée, ramenée aux données utiles aux statistiques (F12) */
export interface StatRound {
  id: string;
  courseId: string;
  courseName: string;
  startedAt: number;
  status: "active" | "finished" | "abandoned";
  slope: number | null;
  courseRating: number | null;
  holes: StatHole[];
}

export interface RoundSummary {
  id: string;
  courseName: string;
  startedAt: number;
  holeCount: number;
  played: number;
  strokes: number;
  toPar: number | null;
  stableford: number | null;
  /** Différentiel WHS, null si la partie n'est pas éligible ; voir `differentialReason` */
  differential: number | null;
  differentialReason: string | null;
}

const EIGHTEEN = 18;

const differentialOf = (
  round: StatRound
): { value: number | null; reason: string | null } => {
  if (round.status !== "finished") {
    return { value: null, reason: "partie non clôturée" };
  }
  if (round.holes.length !== EIGHTEEN) {
    // La formule WHS du score attendu sur 9 trous n'est pas publiée : pas de conversion inventée
    return { value: null, reason: "9 trous : non calculé" };
  }
  if (round.holes.some((h) => !h.score || h.par === null)) {
    return { value: null, reason: "score ou par manquant" };
  }
  if (round.slope === null || round.courseRating === null) {
    return { value: null, reason: "Slope ou SSS manquant" };
  }
  const adjusted = adjustedGrossScore(
    round.holes.map((h) => ({
      par: h.par as number,
      strokes: h.score?.strokes ?? 0,
      received: h.received,
    }))
  );
  return {
    value: scoreDifferential(adjusted, round.courseRating, round.slope),
    reason: null,
  };
};

export const summarizeRound = (round: StatRound): RoundSummary => {
  let strokes = 0;
  let toPar: number | null = 0;
  let stableford: number | null = 0;
  let played = 0;
  for (const hole of round.holes) {
    if (!hole.score) {
      continue;
    }
    played += 1;
    strokes += hole.score.strokes;
    if (hole.par === null) {
      toPar = null;
      stableford = null;
      continue;
    }
    if (toPar !== null) {
      toPar += hole.score.strokes - hole.par;
    }
    if (stableford !== null) {
      stableford =
        hole.received === null
          ? null
          : stableford +
            Math.max(0, 2 + hole.par + hole.received - hole.score.strokes);
    }
  }
  const differential = differentialOf(round);
  return {
    id: round.id,
    courseName: round.courseName,
    startedAt: round.startedAt,
    holeCount: round.holes.length,
    played,
    strokes,
    toPar: played > 0 ? toPar : null,
    stableford: played > 0 ? stableford : null,
    differential: differential.value,
    differentialReason: differential.reason,
  };
};

export type ScoreCategory =
  | "eagle"
  | "birdie"
  | "par"
  | "bogey"
  | "double"
  | "triple";

export const SCORE_CATEGORIES: { key: ScoreCategory; label: string }[] = [
  { key: "eagle", label: "Eagle ou mieux" },
  { key: "birdie", label: "Birdie" },
  { key: "par", label: "Par" },
  { key: "bogey", label: "Bogey" },
  { key: "double", label: "Double bogey" },
  { key: "triple", label: "Triple bogey ou plus" },
];

const categoryOf = (toPar: number): ScoreCategory => {
  if (toPar <= -2) {
    return "eagle";
  }
  const map: Record<number, ScoreCategory> = {
    [-1]: "birdie",
    0: "par",
    1: "bogey",
    2: "double",
  };
  return map[toPar] ?? "triple";
};

export interface Ratio {
  hit: number;
  total: number;
}

export interface Statistics {
  rounds: number;
  /** Score brut moyen des parties complètes, par nombre de trous */
  averageGross: { holes: number; value: number; rounds: number }[];
  puttsPerHole: number | null;
  fairways: Ratio;
  gir: Ratio;
  /** Coups moyens par type de trou */
  byPar: { par: number; average: number; holes: number }[];
  distribution: Record<ScoreCategory, number>;
  index: IndexEstimate | null;
}

const average = (values: number[]): number | null =>
  values.length === 0
    ? null
    : values.reduce((sum, v) => sum + v, 0) / values.length;

/** Statistiques d'un ensemble de parties, triées de la plus récente à la plus ancienne */
export const computeStatistics = (rounds: StatRound[]): Statistics => {
  const distribution: Record<ScoreCategory, number> = {
    eagle: 0,
    birdie: 0,
    par: 0,
    bogey: 0,
    double: 0,
    triple: 0,
  };
  const fairways: Ratio = { hit: 0, total: 0 };
  const gir: Ratio = { hit: 0, total: 0 };
  const putts: number[] = [];
  const byPar = new Map<number, number[]>();
  const complete = new Map<number, number[]>();
  for (const round of rounds) {
    const summary = summarizeRound(round);
    if (summary.played === summary.holeCount && summary.holeCount > 0) {
      complete.set(summary.holeCount, [
        ...(complete.get(summary.holeCount) ?? []),
        summary.strokes,
      ]);
    }
    for (const { par, score } of round.holes) {
      if (!score) {
        continue;
      }
      if (score.putts !== undefined) {
        putts.push(score.putts);
      }
      if (par === null) {
        continue;
      }
      distribution[categoryOf(score.strokes - par)] += 1;
      byPar.set(par, [...(byPar.get(par) ?? []), score.strokes]);
      if (par > 3 && score.fairway) {
        fairways.total += 1;
        fairways.hit += score.fairway === "center" ? 1 : 0;
      }
      if (score.putts !== undefined) {
        gir.total += 1;
        gir.hit += score.strokes - score.putts <= par - 2 ? 1 : 0;
      }
    }
  }
  const differentials = rounds.flatMap((r) => {
    const value = summarizeRound(r).differential;
    return value === null ? [] : [value];
  });
  return {
    rounds: rounds.length,
    averageGross: [...complete.entries()]
      .map(([holes, scores]) => ({
        holes,
        value: average(scores) ?? 0,
        rounds: scores.length,
      }))
      .toSorted((a, b) => b.holes - a.holes),
    puttsPerHole: average(putts),
    fairways,
    gir,
    byPar: [...byPar.entries()]
      .map(([par, scores]) => ({
        par,
        average: average(scores) ?? 0,
        holes: scores.length,
      }))
      .toSorted((a, b) => a.par - b.par),
    distribution,
    index: estimateIndex(differentials),
  };
};
