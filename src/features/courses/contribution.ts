import type { Course } from "./types";

/** Ce qui manque à un golf pour que toutes les distances soient disponibles (F23) */
export interface MissingData {
  /** Numéros (ou rangs) des trous sans green relié */
  holesWithoutGreen: string[];
  /** Numéros des trous sans départ relié */
  holesWithoutTee: string[];
  /** Trous sans numéro ou sans par */
  holesWithoutTags: string[];
  hazardCount: number;
}

const holeLabel = (ref: number | null, index: number): string =>
  ref === null ? `ligne ${index + 1} sans numéro` : String(ref);

export const missingData = (course: Course): MissingData => {
  const labelled = course.holes.map((h, i) => ({
    h,
    label: holeLabel(h.ref, i),
  }));
  return {
    holesWithoutGreen: labelled
      .filter(({ h }) => !h.greenId)
      .map(({ label }) => label),
    holesWithoutTee: labelled
      .filter(({ h }) => h.teeIds.length === 0)
      .map(({ label }) => label),
    holesWithoutTags: labelled
      .filter(({ h }) => h.ref === null || h.par === null)
      .map(({ label }) => label),
    hazardCount: course.hazards.length,
  };
};

const ZOOM = 17;
const DECIMALS = 5;

/** Éditeur iD d'OpenStreetMap, centré sur le golf */
export const idEditorUrl = (course: Pick<Course, "center">): string => {
  const [lon, lat] = course.center;
  return `https://www.openstreetmap.org/edit?editor=id#map=${ZOOM}/${lat.toFixed(DECIMALS)}/${lon.toFixed(DECIMALS)}`;
};
