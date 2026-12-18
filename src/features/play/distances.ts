import { elevationAt } from "../courses/elevation";
import { distance, distanceToRing, localFrame } from "../courses/geo";
import type { Green, Hazard, HazardKind, Hole, LonLat } from "../courses/types";

export interface GreenDistances {
  /** Distance au centre du green, ou au bout de la ligne de jeu si le green n'est pas cartographié */
  center: number;
  /** Entrée et sortie du green sur la ligne joueur vers centre (F07 RG1), null si non calculable */
  front: number | null;
  back: number | null;
}

type Vec = [number, number];

/** Paramètres t (en mètres) où le rayon issu de l'origine dans la direction `dir` coupe le contour */
const rayIntersections = (dir: Vec, ring: Vec[]): number[] => {
  const hits: number[] = [];
  for (let i = 1; i < ring.length; i += 1) {
    const [ax, ay] = ring[i - 1] as Vec;
    const [bx, by] = ring[i] as Vec;
    const ex = bx - ax;
    const ey = by - ay;
    const denom = dir[0] * ey - dir[1] * ex;
    if (Math.abs(denom) < 1e-12) {
      continue;
    }
    const t = (ax * ey - ay * ex) / denom;
    const u = (ax * dir[1] - ay * dir[0]) / denom;
    if (t >= 0 && u >= 0 && u <= 1) {
      hits.push(t);
    }
  }
  return hits;
};

export const greenDistances = (
  player: LonLat,
  hole: Hole,
  green: Green | undefined
): GreenDistances => {
  if (!green) {
    return {
      center: distance(player, hole.line.at(-1) as LonLat),
      front: null,
      back: null,
    };
  }
  const center = distance(player, green.center);
  const frame = localFrame(player);
  const [cx, cy] = frame.toLocal(green.center);
  const norm = Math.hypot(cx, cy);
  if (norm < 1) {
    return { center, front: null, back: null };
  }
  const hits = rayIntersections(
    [cx / norm, cy / norm],
    green.outline.map(frame.toLocal)
  );
  if (hits.length < 2) {
    // Joueur sur le green, ou contour irrégulier : seul le centre est fiable
    return { center, front: null, back: null };
  }
  return { center, front: Math.min(...hits), back: Math.max(...hits) };
};

export interface HazardDistance {
  id: string;
  kind: HazardKind;
  /** Distance pour atteindre l'obstacle */
  reach: number;
  /** Distance pour le passer */
  carry: number;
}

/** Marge au-delà du centre du green pour garder un obstacle « devant » le joueur */
const BEYOND_GREEN_M = 20;

/** Obstacles devant le joueur, du plus proche au plus lointain (F07) */
export const hazardDistances = (
  player: LonLat,
  target: LonLat,
  hazards: Hazard[]
): HazardDistance[] => {
  const frame = localFrame(player);
  const [tx, ty] = frame.toLocal(target);
  const targetDistance = Math.hypot(tx, ty);
  if (targetDistance < 1) {
    return [];
  }
  const dir: Vec = [tx / targetDistance, ty / targetDistance];
  return hazards
    .flatMap((hazard) => {
      const pts = hazard.outline.map(frame.toLocal);
      const ahead = pts.some(([x, y]) => x * dir[0] + y * dir[1] > 0);
      const reach = distanceToRing(player, hazard.outline);
      if (!ahead || reach === 0 || reach > targetDistance + BEYOND_GREEN_M) {
        return [];
      }
      const carry = Math.max(...pts.map(([x, y]) => Math.hypot(x, y)));
      return [{ id: hazard.id, kind: hazard.kind, reach, carry }];
    })
    .toSorted((a, b) => a.reach - b.reach);
};

export interface ElevationInfo {
  /** Dénivelé joueur vers centre du green en mètres, positif en montée */
  delta: number;
  /** Distance jouée estimée (F07 RG4) */
  playsLike: number;
}

export const elevationInfo = (
  player: LonLat,
  hole: Hole,
  green: Green | undefined,
  centerDistance: number,
  factor: number
): ElevationInfo | null => {
  const from = hole.corridor ? elevationAt(hole.corridor, player) : null;
  const to = green?.elevation ?? hole.profile?.at(-1) ?? null;
  if (from === null || to === null || to === undefined) {
    return null;
  }
  const delta = to - from;
  return { delta, playsLike: centerDistance + delta * factor };
};
