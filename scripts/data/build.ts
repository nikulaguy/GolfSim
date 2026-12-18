/**
 * Transforme un instantané OSM en parcours exploitables par l'app (F21).
 * Fonctions pures, testées dans build.test.ts.
 */
import {
  bbox as computeBbox,
  distance,
  distanceToLine,
  distanceToRing,
  lineLength,
  pointInRing,
  ringCentroid,
} from "../../src/features/courses/geo.ts";
// Partagées avec le guide de contribution de l'app (F23)
import {
  GREEN_MATCH_M,
  TEE_MATCH_M,
} from "../../src/features/courses/matching.ts";
import type {
  Course,
  CoverageStatus,
  Green,
  Hazard,
  HazardKind,
  Hole,
  LonLat,
  Ring,
  Tee,
} from "../../src/features/courses/types.ts";
import type { OsmFeature, OsmSnapshot } from "./osm.ts";
/** Distance max entre la ligne de jeu et un obstacle rattaché */
export const HAZARD_MATCH_M = 60;
/** Marge pour rattacher au golf un élément situé juste hors de son périmètre */
const COURSE_MARGIN_M = 80;

const HAZARD_KINDS: Record<string, HazardKind> = {
  bunker: "bunker",
  water_hazard: "water",
  lateral_water_hazard: "lateral_water",
  out_of_bounds: "out_of_bounds",
};

const parseInt10 = (value: string | undefined): number | null => {
  if (!value) {
    return null;
  }
  const n = Math.trunc(Number(value));
  return Number.isFinite(n) ? n : null;
};

export const slugify = (text: string): string =>
  text
    .normalize("NFD")
    .replaceAll(/[\u0300-\u036F]/gu, "")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-|-$/gu, "");

const anchor = (feature: OsmFeature): LonLat =>
  feature.kind === "area"
    ? ringCentroid(feature.coords)
    : (feature.coords[0] as LonLat);

const rings = (feature: OsmFeature): Ring[] =>
  feature.rings ?? [feature.coords];

const inCourse = (point: LonLat, course: OsmFeature): boolean =>
  rings(course).some((ring) => pointInRing(point, ring));

const nearCourse = (point: LonLat, course: OsmFeature): number =>
  Math.min(...rings(course).map((ring) => distanceToRing(point, ring)));

/** Rattache chaque élément au golf qui le contient, ou au plus proche à moins de 80 m */
export const assignToCourses = (
  snapshot: OsmSnapshot
): Map<string, OsmFeature[]> => {
  const byCourse = new Map<string, OsmFeature[]>(
    snapshot.courses.map((c) => [c.id, []])
  );
  for (const feature of snapshot.features) {
    const point =
      feature.tags.golf === "hole"
        ? (feature.coords.at(-1) as LonLat)
        : anchor(feature);
    let target = snapshot.courses.find((c) => inCourse(point, c));
    if (!target) {
      let best = COURSE_MARGIN_M;
      for (const course of snapshot.courses) {
        const d = nearCourse(point, course);
        if (d < best) {
          best = d;
          target = course;
        }
      }
    }
    if (target) {
      byCourse.get(target.id)?.push(feature);
    }
  }
  return byCourse;
};

const toGreen = (feature: OsmFeature): Green => ({
  id: feature.id,
  outline: feature.coords,
  center: ringCentroid(feature.coords),
});

const toTee = (feature: OsmFeature): Tee => ({
  id: feature.id,
  position: anchor(feature),
  ...(feature.kind === "area" && { outline: feature.coords }),
  ...((feature.tags.tee ?? feature.tags.colour ?? feature.tags.name) && {
    label: feature.tags.tee ?? feature.tags.colour ?? feature.tags.name,
  }),
});

const hazardKind = (feature: OsmFeature): HazardKind | null => {
  if (feature.tags.golf) {
    return HAZARD_KINDS[feature.tags.golf] ?? null;
  }
  return feature.tags.natural === "water" ? "water" : null;
};

const nearestWithin = <T>(
  items: T[],
  measure: (item: T) => number,
  max: number
): T | null => {
  let best: T | null = null;
  let bestDistance = max;
  for (const item of items) {
    const d = measure(item);
    if (d <= bestDistance) {
      best = item;
      bestDistance = d;
    }
  }
  return best;
};

const toHole = (
  feature: OsmFeature,
  greens: Green[],
  tees: Tee[],
  hazards: Hazard[]
): Hole => {
  const line = feature.coords;
  const start = line[0] as LonLat;
  const end = line.at(-1) as LonLat;
  const green = nearestWithin(
    greens,
    (g) => distanceToRing(end, g.outline),
    GREEN_MATCH_M
  );
  const loop = feature.tags["golf:course:name"] ?? feature.tags["golf:course"];
  return {
    id: feature.id,
    ref: parseInt10(feature.tags.ref),
    par: parseInt10(feature.tags.par),
    handicap: parseInt10(feature.tags.handicap),
    ...(loop && { loop }),
    line,
    length: Math.round(lineLength(line)),
    greenId: green?.id ?? null,
    teeIds: tees
      .filter((t) => distance(t.position, start) <= TEE_MATCH_M)
      .map((t) => t.id),
    hazardIds: hazards
      .filter((h) =>
        h.outline.some((p) => distanceToLine(p, line) <= HAZARD_MATCH_M)
      )
      .map((h) => h.id),
  };
};

/** Complet : au moins 9 trous et 90 % rattachés à un green. Partiel : des trous ou des greens. */
export const coverageStatus = (
  holes: Hole[],
  greenCount: number
): CoverageStatus => {
  const withGreen = holes.filter((h) => h.greenId).length;
  if (holes.length >= 9 && withGreen >= holes.length * 0.9) {
    return "complete";
  }
  return holes.length > 0 || greenCount > 0 ? "partial" : "missing";
};

const compareHoles = (a: Hole, b: Hole): number =>
  (a.loop ?? "").localeCompare(b.loop ?? "", "fr") ||
  (a.ref ?? 99) - (b.ref ?? 99);

export const buildCourse = (
  course: OsmFeature,
  features: OsmFeature[],
  osmDate: string
): Course => {
  const greens = features
    .filter((f) => f.tags.golf === "green" && f.kind === "area")
    .map(toGreen);
  const tees = features.filter((f) => f.tags.golf === "tee").map(toTee);
  const hazards: Hazard[] = features.flatMap((f) => {
    const kind = hazardKind(f);
    return kind && f.kind === "area"
      ? [{ id: f.id, kind, outline: f.coords }]
      : [];
  });
  const fairways = features
    .filter((f) => f.tags.golf === "fairway" && f.kind === "area")
    .map((f) => f.coords);
  const holes = features
    .filter((f) => f.tags.golf === "hole" && f.kind === "line")
    .map((f) => toHole(f, greens, tees, hazards))
    .toSorted(compareHoles);
  const name = course.tags.name ?? "Golf sans nom";
  return {
    id: `${slugify(name)}-${course.id}`,
    osmId: course.id,
    name,
    ...(course.tags["addr:city"] && { city: course.tags["addr:city"] }),
    center: ringCentroid(course.coords),
    bbox: computeBbox(rings(course).flat()),
    status: coverageStatus(holes, greens.length),
    holes,
    greens,
    tees,
    hazards,
    fairways,
    osmDate,
  };
};

export const buildCourses = (snapshot: OsmSnapshot): Course[] => {
  const byCourse = assignToCourses(snapshot);
  return snapshot.courses
    .map((course) =>
      buildCourse(course, byCourse.get(course.id) ?? [], snapshot.fetchedAt)
    )
    .toSorted((a, b) => a.name.localeCompare(b.name, "fr"));
};
