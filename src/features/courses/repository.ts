import { downloadTiles, removeTiles, tilesForBbox } from "../map/tiles";
import type { Tile } from "../map/tiles";
import type { Course, CourseIndex } from "./types";

/** Cache dédié aux golfs téléchargés pour le hors ligne (F04 RG3) */
export const COURSE_CACHE = "simgolf-courses";

const courseUrl = (id: string): string =>
  `${import.meta.env.BASE_URL}courses/${id}.json`;
const indexUrl = (): string => `${import.meta.env.BASE_URL}courses/index.json`;

const hasCaches = (): boolean => typeof caches !== "undefined";

const openCache = (): Promise<Cache> => caches.open(COURSE_CACHE);

const fromCache = async (url: string): Promise<Response | undefined> => {
  if (!hasCaches()) {
    return undefined;
  }
  const cache = await openCache();
  return cache.match(url);
};

const fetchJson = async <T>(url: string): Promise<T> => {
  try {
    const response = await fetch(url);
    if (response.ok) {
      if (hasCaches()) {
        // Index et golfs consultés restent disponibles hors ligne
        const cache = await openCache();
        await cache.put(url, response.clone());
      }
      return (await response.json()) as T;
    }
  } catch {
    // Réseau absent : repli sur le cache ci-dessous
  }
  const cached = await fromCache(url);
  if (!cached) {
    throw new Error("Données indisponibles hors ligne");
  }
  return (await cached.json()) as T;
};

export const loadCourseIndex = (): Promise<CourseIndex> =>
  fetchJson<CourseIndex>(indexUrl());

/** Golf détaillé : cache d'abord (téléchargé), sinon réseau */
export const loadCourse = async (id: string): Promise<Course> => {
  const cached = await fromCache(courseUrl(id));
  if (cached) {
    return (await cached.json()) as Course;
  }
  return fetchJson<Course>(courseUrl(id));
};

/** Marqueur écrit quand le golf et ses photos aériennes sont tous téléchargés */
const offlineMarkerUrl = (id: string): string =>
  `${import.meta.env.BASE_URL}courses/${id}.offline`;

/** Marge autour du golf couverte par les photos, en degrés (environ 60 m) */
const TILE_MARGIN_DEG = 0.0008;

export const courseTiles = (course: Course): Tile[] => {
  const [west, south, east, north] = course.bbox;
  return tilesForBbox([
    west - TILE_MARGIN_DEG,
    south - TILE_MARGIN_DEG,
    east + TILE_MARGIN_DEG,
    north + TILE_MARGIN_DEG,
  ]);
};

export const isCourseOffline = async (id: string): Promise<boolean> =>
  Boolean(
    (await fromCache(courseUrl(id))) && (await fromCache(offlineMarkerUrl(id)))
  );

/** Golf et photos aériennes enregistrés pour jouer sans réseau (F04 RG3) */
export const saveCourseOffline = async (
  id: string,
  onProgress: (done: number, total: number) => void
): Promise<void> => {
  const course = await loadCourse(id);
  const tiles = courseTiles(course);
  await downloadTiles(tiles, (done) => onProgress(done, tiles.length));
  const cache = await openCache();
  await cache.put(offlineMarkerUrl(id), new Response(String(tiles.length)));
};

export const removeOfflineCourse = async (id: string): Promise<void> => {
  if (!hasCaches()) {
    return;
  }
  const cached = await fromCache(courseUrl(id));
  if (cached) {
    const course = (await cached.json()) as Course;
    await removeTiles(courseTiles(course));
  }
  const cache = await openCache();
  await cache.delete(courseUrl(id));
  await cache.delete(offlineMarkerUrl(id));
};
