import type { DistanceUnit } from "../settings/settings";

const METERS_PER_YARD = 0.9144;

/** Distance arrondie dans l'unité choisie */
export const toUnit = (meters: number, unit: DistanceUnit): number =>
  Math.round(unit === "yd" ? meters / METERS_PER_YARD : meters);

export const unitShort = (unit: DistanceUnit): string =>
  unit === "yd" ? "yd" : "m";
export const unitLong = (unit: DistanceUnit, value: number): string => {
  if (unit === "yd") {
    return value > 1 ? "yards" : "yard";
  }
  return value > 1 ? "mètres" : "mètre";
};

/** « 142 m » pour l'affichage, « 142 mètres » pour la synthèse vocale */
export const formatDistance = (meters: number, unit: DistanceUnit): string =>
  `${toUnit(meters, unit)} ${unitShort(unit)}`;
export const speakDistance = (meters: number, unit: DistanceUnit): string => {
  const value = toUnit(meters, unit);
  return `${value} ${unitLong(unit, value)}`;
};

/** Dénivelé signé, ex. « +3 m » ou « −2 m » (vrai signe moins) */
export const formatDelta = (meters: number): string => {
  const rounded = Math.round(meters);
  if (rounded === 0) {
    return "0 m";
  }
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded)} m`;
};
