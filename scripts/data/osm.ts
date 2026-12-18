/**
 * Récupération des données OSM des golfs d'Île-de-France.
 * Source principale : Overpass (plusieurs instances). Secours : API OSM, une requête par golf.
 */
import { setTimeout as wait } from "node:timers/promises";

import type { LonLat, Ring } from "../../src/features/courses/types.ts";
import knownCourses from "./known-courses.json" with { type: "json" };

export interface OsmFeature {
  /** Identifiant OSM court : w123, r456, n789 */
  id: string;
  tags: Record<string, string>;
  kind: "point" | "line" | "area";
  /** Point : 1 coordonnée. Ligne : la ligne. Surface : anneau extérieur principal */
  coords: LonLat[];
  /** Tous les anneaux extérieurs (multipolygones) */
  rings?: Ring[];
}

export interface OsmSnapshot {
  fetchedAt: string;
  source: string;
  courses: OsmFeature[];
  features: OsmFeature[];
}

const USER_AGENT = "SimGolf-data/0.1 (usage personnel, extraction ponctuelle)";
const OVERPASS_INSTANCES = [
  "https://overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];
const OSM_API = "https://api.openstreetmap.org/api/0.6";
/** Pause entre deux requêtes à l'API OSM (politique d'usage) */
const OSM_API_DELAY_MS = 1000;
/** Marge autour du périmètre du golf pour capter départs et obstacles en bordure, en degrés (~110 m) */
const BBOX_MARGIN_DEG = 0.001;

const OVERPASS_QUERY = `[out:json][timeout:600];
area["ISO3166-2"="FR-IDF"]->.idf;
(way["leisure"="golf_course"](area.idf);relation["leisure"="golf_course"](area.idf);)->.courses;
.courses map_to_area->.ca;
(nwr["golf"](area.ca);way["natural"="water"](area.ca);relation["natural"="water"](area.ca);)->.feat;
(.courses;.feat;);
out tags geom qt;`;

const sleep = (ms: number): Promise<void> => wait(ms);

export const isCourse = (tags: Record<string, string>): boolean =>
  tags.leisure === "golf_course";
export const isGolfFeature = (tags: Record<string, string>): boolean =>
  Boolean(tags.golf) || tags.natural === "water";

const shortId = (type: string, id: number): string => `${type[0]}${id}`;

const sameCoord = (a: LonLat | undefined, b: LonLat | undefined): boolean =>
  Boolean(a && b && a[0] === b[0] && a[1] === b[1]);

/** Assemble des tronçons de ways en anneaux fermés (membres outer d'un multipolygone) */
export const joinRings = (segments: LonLat[][]): Ring[] => {
  const pool = segments.filter((s) => s.length > 1).map((s) => [...s]);
  const rings: Ring[] = [];
  while (pool.length > 0) {
    const ring = pool.shift() as LonLat[];
    let extended = true;
    while (!sameCoord(ring[0], ring.at(-1)) && extended) {
      extended = false;
      for (let i = 0; i < pool.length; i += 1) {
        const seg = pool[i] as LonLat[];
        const end = ring.at(-1);
        if (sameCoord(seg[0], end)) {
          ring.push(...seg.slice(1));
        } else if (sameCoord(seg.at(-1), end)) {
          ring.push(...seg.toReversed().slice(1));
        } else {
          continue;
        }
        pool.splice(i, 1);
        extended = true;
        break;
      }
    }
    if (ring.length >= 4 && sameCoord(ring[0], ring.at(-1))) {
      rings.push(ring);
    }
  }
  return rings;
};

const wayKind = (
  coords: LonLat[],
  tags: Record<string, string>
): "line" | "area" =>
  sameCoord(coords[0], coords.at(-1)) &&
  coords.length >= 4 &&
  tags.golf !== "hole"
    ? "area"
    : "line";

const largestFirst = (rings: Ring[]): Ring[] =>
  rings.toSorted((a, b) => b.length - a.length);

/** Éléments OSM avec géométrie résolue : point, way (liste de coordonnées) ou relation (tronçons outer) */
type Resolved =
  | { type: "node"; id: number; tags: Record<string, string>; coord: LonLat }
  | { type: "way"; id: number; tags: Record<string, string>; coords: LonLat[] }
  | {
      type: "relation";
      id: number;
      tags: Record<string, string>;
      outers: LonLat[][];
    };

const toFeature = (el: Resolved): OsmFeature | null => {
  const id = shortId(el.type, el.id);
  if (el.type === "node") {
    return { id, tags: el.tags, kind: "point", coords: [el.coord] };
  }
  if (el.type === "way") {
    if (el.coords.length < 2) {
      return null;
    }
    return {
      id,
      tags: el.tags,
      kind: wayKind(el.coords, el.tags),
      coords: el.coords,
    };
  }
  const rings = largestFirst(joinRings(el.outers));
  const [main] = rings;
  if (!main) {
    return null;
  }
  return { id, tags: el.tags, kind: "area", coords: main, rings };
};

const split = (
  resolved: Resolved[],
  fetchedAt: string,
  source: string
): OsmSnapshot => {
  const courses: OsmFeature[] = [];
  const features: OsmFeature[] = [];
  const seen = new Set<string>();
  for (const el of resolved) {
    const feature = toFeature(el);
    if (!feature || seen.has(feature.id)) {
      continue;
    }
    seen.add(feature.id);
    if (isCourse(feature.tags) && feature.kind === "area") {
      courses.push(feature);
    } else if (isGolfFeature(feature.tags)) {
      features.push(feature);
    }
  }
  return { fetchedAt, source, courses, features };
};

// Overpass

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  tags?: Record<string, string>;
  lat?: number;
  lon?: number;
  geometry?: { lat: number; lon: number }[];
  members?: {
    type: string;
    role: string;
    geometry?: { lat: number; lon: number }[];
  }[];
}

const geom = (g: { lat: number; lon: number }[] = []): LonLat[] =>
  g.map(({ lat, lon }) => [lon, lat]);

const fromOverpass = (elements: OverpassElement[]): Resolved[] =>
  elements.flatMap((el): Resolved[] => {
    const tags = el.tags ?? {};
    if (el.type === "node" && el.lat !== undefined && el.lon !== undefined) {
      return [{ type: "node", id: el.id, tags, coord: [el.lon, el.lat] }];
    }
    if (el.type === "way") {
      return [{ type: "way", id: el.id, tags, coords: geom(el.geometry) }];
    }
    if (el.type === "relation") {
      const outers = (el.members ?? [])
        .filter((m) => m.type === "way" && m.role !== "inner")
        .map((m) => geom(m.geometry));
      return [{ type: "relation", id: el.id, tags, outers }];
    }
    return [];
  });

export const fetchFromOverpass = async (): Promise<OsmSnapshot> => {
  const errors: string[] = [];
  for (const url of OVERPASS_INSTANCES) {
    try {
      // Sonde rapide : une instance en panne ne doit pas bloquer plusieurs minutes
      // Séquentiel volontaire : politique d'usage de l'API OSM et repli d'une instance à l'autre
      // oxlint-disable-next-line no-await-in-loop
      const status = await fetch(url.replace("/interpreter", "/status"), {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(15_000),
      });
      if (!status.ok) {
        errors.push(`${url} : statut HTTP ${status.status}`);
        continue;
      }
      // oxlint-disable-next-line no-await-in-loop
      const response = await fetch(url, {
        method: "POST",
        headers: { "User-Agent": USER_AGENT },
        body: new URLSearchParams({ data: OVERPASS_QUERY }),
        signal: AbortSignal.timeout(300_000),
      });
      // oxlint-disable-next-line no-await-in-loop
      const text = await response.text();
      if (!(response.ok && text.trimStart().startsWith("{"))) {
        errors.push(`${url} : HTTP ${response.status}`);
        continue;
      }
      const json = JSON.parse(text) as {
        elements: OverpassElement[];
        osm3s?: { timestamp_osm_base?: string };
      };
      return split(
        fromOverpass(json.elements),
        json.osm3s?.timestamp_osm_base ?? new Date().toISOString(),
        url
      );
    } catch (error) {
      errors.push(`${url} : ${(error as Error).message}`);
    }
  }
  throw new Error(`Overpass indisponible :\n${errors.join("\n")}`);
};

// API OSM

interface ApiElement {
  type: "node" | "way" | "relation";
  id: number;
  tags?: Record<string, string>;
  lat?: number;
  lon?: number;
  nodes?: number[];
  members?: { type: string; ref: number; role: string }[];
}

const apiGet = async (path: string): Promise<ApiElement[]> => {
  const response = await fetch(`${OSM_API}${path}`, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) {
    throw new Error(`API OSM ${path} : HTTP ${response.status}`);
  }
  const json = (await response.json()) as { elements: ApiElement[] };
  await sleep(OSM_API_DELAY_MS);
  return json.elements;
};

/** Résout la géométrie des éléments d'une réponse de l'API OSM */
export const fromApi = (elements: ApiElement[]): Resolved[] => {
  const nodes = new Map<number, LonLat>();
  const ways = new Map<number, LonLat[]>();
  for (const el of elements) {
    if (el.type === "node" && el.lat !== undefined && el.lon !== undefined) {
      nodes.set(el.id, [el.lon, el.lat]);
    }
  }
  const resolved: Resolved[] = [];
  for (const el of elements) {
    if (el.type === "way") {
      const coords = (el.nodes ?? [])
        .map((n) => nodes.get(n))
        .filter((c): c is LonLat => Boolean(c));
      ways.set(el.id, coords);
      if (el.tags) {
        resolved.push({ type: "way", id: el.id, tags: el.tags, coords });
      }
    }
  }
  for (const el of elements) {
    const tags = el.tags ?? {};
    if (el.type === "node" && el.tags && nodes.has(el.id)) {
      resolved.push({
        type: "node",
        id: el.id,
        tags,
        coord: nodes.get(el.id) as LonLat,
      });
    }
    if (el.type === "relation" && tags.type === "multipolygon") {
      const outers = (el.members ?? [])
        .filter((m) => m.type === "way" && m.role !== "inner")
        .map((m) => ways.get(m.ref) ?? []);
      resolved.push({ type: "relation", id: el.id, tags, outers });
    }
  }
  return resolved;
};

const bboxParam = (coords: LonLat[]): string => {
  const lons = coords.map(([lon]) => lon);
  const lats = coords.map(([, lat]) => lat);
  return [
    Math.min(...lons) - BBOX_MARGIN_DEG,
    Math.min(...lats) - BBOX_MARGIN_DEG,
    Math.max(...lons) + BBOX_MARGIN_DEG,
    Math.max(...lats) + BBOX_MARGIN_DEG,
  ]
    .map((v) => v.toFixed(6))
    .join(",");
};

export const fetchFromOsmApi = async (
  log: (message: string) => void
): Promise<OsmSnapshot> => {
  const resolved: Resolved[] = [];
  for (const [index, { type, id }] of knownCourses.entries()) {
    // Séquentiel volontaire : politique d'usage de l'API OSM et repli d'une instance à l'autre
    // oxlint-disable-next-line no-await-in-loop
    const full = fromApi(await apiGet(`/${type}/${id}/full.json`));
    const course = full.find((el) => el.type === type && el.id === id);
    const feature = course ? toFeature(course) : null;
    if (!feature) {
      log(`  ${type}/${id} : géométrie introuvable, ignoré`);
      continue;
    }
    resolved.push(
      course as Resolved,
      ...fromApi(
        // oxlint-disable-next-line no-await-in-loop
        await apiGet(
          `/map.json?bbox=${bboxParam((feature.rings ?? [feature.coords]).flat())}`
        )
      )
    );
    log(
      `  ${index + 1}/${knownCourses.length} ${feature.tags.name ?? feature.id}`
    );
  }
  return split(resolved, new Date().toISOString(), OSM_API);
};
