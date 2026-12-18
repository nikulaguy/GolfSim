import type { LonLat } from "../courses/types";
import type { ClubDistance, ClubId } from "../settings/settings";

/** Coup mesuré au GPS (F09) */
export interface Shot {
  id: string;
  roundId: string | null;
  holeId: string | null;
  club: ClubId | null;
  from: LonLat;
  to: LonLat;
  /** Distance en mètres */
  meters: number;
  at: number;
}

/** F09 RG2 : nombre de mesures avant de remplacer la distance saisie */
export const MIN_SHOTS_FOR_MEDIAN = 5;

export const median = (values: number[]): number | null => {
  if (values.length === 0) {
    return null;
  }
  const sorted = values.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? ((sorted[middle - 1] as number) + (sorted[middle] as number)) / 2
    : (sorted[middle] as number);
};

export interface ClubMeasure {
  club: ClubId;
  count: number;
  median: number | null;
}

/** Médiane des coups mesurés, par club */
export const measuresByClub = (shots: Shot[]): Map<ClubId, ClubMeasure> => {
  const groups = new Map<ClubId, number[]>();
  for (const shot of shots) {
    if (shot.club) {
      groups.set(shot.club, [...(groups.get(shot.club) ?? []), shot.meters]);
    }
  }
  return new Map(
    [...groups.entries()].map(([club, values]) => [
      club,
      { club, count: values.length, median: median(values) },
    ])
  );
};

export interface EffectiveDistance {
  club: ClubId;
  meters: number;
  source: "mesurée" | "saisie";
}

/** Distance retenue par club : médiane mesurée après 5 coups, sinon distance saisie */
export const effectiveDistances = (
  manual: ClubDistance[],
  measures: Map<ClubId, ClubMeasure>
): EffectiveDistance[] => {
  const result = new Map<ClubId, EffectiveDistance>();
  for (const { club, meters } of manual) {
    result.set(club, { club, meters, source: "saisie" });
  }
  for (const measure of measures.values()) {
    if (measure.count >= MIN_SHOTS_FOR_MEDIAN && measure.median !== null) {
      result.set(measure.club, {
        club: measure.club,
        meters: measure.median,
        source: "mesurée",
      });
    }
  }
  return [...result.values()].toSorted((a, b) => a.meters - b.meters);
};

/** Club suggéré (F03 RG2) : le plus court qui atteint la distance, sinon le plus long */
export const suggestClub = (
  distances: EffectiveDistance[],
  meters: number
): EffectiveDistance | null => {
  if (distances.length === 0) {
    return null;
  }
  return (
    distances.find((d) => d.meters >= meters) ??
    (distances.at(-1) as EffectiveDistance)
  );
};
