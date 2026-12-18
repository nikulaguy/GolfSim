import type { LonLat, Ring } from "./types";

const EARTH_RADIUS_M = 6_371_008.8;
const toRad = (deg: number): number => (deg * Math.PI) / 180;
const toDeg = (rad: number): number => (rad * 180) / Math.PI;

/** Distance orthodromique en mètres */
export const distance = (
  [lon1, lat1]: LonLat,
  [lon2, lat2]: LonLat
): number => {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
};

/** Cap initial de a vers b, en degrés depuis le nord (0 à 360) */
export const bearing = ([lon1, lat1]: LonLat, [lon2, lat2]: LonLat): number => {
  const y = Math.sin(toRad(lon2 - lon1)) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.cos(toRad(lon2 - lon1));
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
};

/**
 * Repère local plan (Est, Nord) en mètres autour d'une origine.
 * Projection équirectangulaire : erreur négligeable à l'échelle d'un golf (< 2 km).
 */
export const localFrame = (origin: LonLat) => {
  const cosLat = Math.cos(toRad(origin[1]));
  const metersPerDegLat = (Math.PI / 180) * EARTH_RADIUS_M;
  const metersPerDegLon = metersPerDegLat * cosLat;
  return {
    toLocal: ([lon, lat]: LonLat): [number, number] => [
      (lon - origin[0]) * metersPerDegLon,
      (lat - origin[1]) * metersPerDegLat,
    ],
    toLonLat: ([x, y]: [number, number]): LonLat => [
      origin[0] + x / metersPerDegLon,
      origin[1] + y / metersPerDegLat,
    ],
  };
};

/** Le point est-il dans l'anneau (règle pair-impair) */
export const pointInRing = ([x, y]: LonLat, ring: Ring): boolean => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i] as LonLat;
    const [xj, yj] = ring[j] as LonLat;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
};

/** Centre de gravité de la surface d'un anneau */
export const ringCentroid = (ring: Ring): LonLat => {
  const [first] = ring;
  if (!first) {
    throw new Error("Anneau vide");
  }
  const frame = localFrame(first);
  const pts = ring.map(frame.toLocal);
  let area = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
    const [xi, yi] = pts[i] as [number, number];
    const [xj, yj] = pts[j] as [number, number];
    const cross = xj * yi - xi * yj;
    area += cross;
    cx += (xj + xi) * cross;
    cy += (yj + yi) * cross;
  }
  if (Math.abs(area) < 1e-9) {
    let mx = 0;
    let my = 0;
    for (const [x, y] of pts) {
      mx += x / pts.length;
      my += y / pts.length;
    }
    return frame.toLonLat([mx, my]);
  }
  return frame.toLonLat([cx / (3 * area), cy / (3 * area)]);
};

/** Distance en mètres d'un point à un segment [a, b] */
const distanceToSegment = (
  p: [number, number],
  a: [number, number],
  b: [number, number]
): number => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lengthSq = dx * dx + dy * dy;
  const t =
    lengthSq === 0
      ? 0
      : Math.max(
          0,
          Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lengthSq)
        );
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
};

/** Distance en mètres d'un point à une ligne brisée */
export const distanceToLine = (point: LonLat, line: LonLat[]): number => {
  const frame = localFrame(point);
  const p = frame.toLocal(point);
  const pts = line.map(frame.toLocal);
  if (pts.length === 1) {
    return Math.hypot(...(pts[0] as [number, number]));
  }
  let min = Number.POSITIVE_INFINITY;
  for (let i = 1; i < pts.length; i += 1) {
    min = Math.min(
      min,
      distanceToSegment(
        p,
        pts[i - 1] as [number, number],
        pts[i] as [number, number]
      )
    );
  }
  return min;
};

/** Distance en mètres d'un point à une surface (0 si dedans) */
export const distanceToRing = (point: LonLat, ring: Ring): number =>
  pointInRing(point, ring) ? 0 : distanceToLine(point, ring);

/** Longueur d'une ligne brisée en mètres */
export const lineLength = (line: LonLat[]): number => {
  let total = 0;
  for (let i = 1; i < line.length; i += 1) {
    total += distance(line[i - 1] as LonLat, line[i] as LonLat);
  }
  return total;
};

/** Point situé à `meters` du début de la ligne */
export const pointAlong = (line: LonLat[], meters: number): LonLat => {
  let remaining = meters;
  for (let i = 1; i < line.length; i += 1) {
    const a = line[i - 1] as LonLat;
    const b = line[i] as LonLat;
    const segment = distance(a, b);
    if (remaining <= segment && segment > 0) {
      const t = remaining / segment;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    remaining -= segment;
  }
  return line.at(-1) as LonLat;
};

/** Emprise [ouest, sud, est, nord] */
export const bbox = (points: LonLat[]): [number, number, number, number] => {
  let w = Number.POSITIVE_INFINITY;
  let s = Number.POSITIVE_INFINITY;
  let e = Number.NEGATIVE_INFINITY;
  let n = Number.NEGATIVE_INFINITY;
  for (const [lon, lat] of points) {
    w = Math.min(w, lon);
    s = Math.min(s, lat);
    e = Math.max(e, lon);
    n = Math.max(n, lat);
  }
  return [w, s, e, n];
};
