/**
 * Altitude des parcours (F22) depuis l'IGN Géoplateforme (WMS-R, grilles float32 en Lambert 93).
 * Source principale : MNT LiDAR HD. Trous de couverture complétés par le RGE ALTI 1 m.
 */
import proj4 from "proj4";

import {
  bbox,
  localFrame,
  pointAlong,
  pointInRing,
} from "../../src/features/courses/geo.ts";
import type {
  Course,
  ElevationGrid,
  GreenSlope,
  LonLat,
  Ring,
} from "../../src/features/courses/types.ts";

proj4.defs(
  "EPSG:2154",
  "+proj=lcc +lat_0=46.5 +lon_0=3 +lat_1=49 +lat_2=44 +x_0=700000 +y_0=6600000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs +type=crs"
);
const toL93 = (p: LonLat): [number, number] =>
  proj4("EPSG:4326", "EPSG:2154", p) as [number, number];

const WMS = "https://data.geopf.fr/wms-r";
const LAYERS = {
  lidar: {
    name: "IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93",
    label: "IGN LiDAR HD (MNT)",
  },
  rgeAlti: {
    name: "ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES",
    label: "IGN RGE ALTI 1 m",
  },
} as const;
const NODATA_THRESHOLD = -1000;

/** Arrondit au mètre vers l'extérieur de l'emprise */
const snap = (v: number, dir: -1 | 1): number =>
  dir < 0 ? Math.floor(v) : Math.ceil(v);
/** Résolution de la grille source, en mètres */
const SOURCE_RES_M = 1;
/** Taille max d'une tuile WMS en pixels (le service accepte 5010) */
const TILE_PX = 2000;
/** Marge autour du golf, en mètres */
const COURSE_MARGIN_M = 60;

export const PROFILE_STEP_M = 5;
export const CORRIDOR_STEP_M = 10;
export const CORRIDOR_MARGIN_M = 40;
export const GREEN_STEP_M = 2;

/** Raster en Lambert 93 : origine nord-ouest, lignes du nord au sud */
interface Raster {
  west: number;
  north: number;
  width: number;
  height: number;
  data: Float32Array;
}

const fetchTile = async (
  layer: string,
  w: number,
  s: number,
  e: number,
  n: number
): Promise<Float32Array> => {
  const width = Math.round((e - w) / SOURCE_RES_M);
  const height = Math.round((n - s) / SOURCE_RES_M);
  const params = new URLSearchParams({
    SERVICE: "WMS",
    VERSION: "1.3.0",
    REQUEST: "GetMap",
    LAYERS: layer,
    STYLES: "normal",
    CRS: "EPSG:2154",
    BBOX: [w, s, e, n].join(","),
    WIDTH: String(width),
    HEIGHT: String(height),
    FORMAT: "image/x-bil;bits=32",
  });
  const response = await fetch(`${WMS}?${params}`, {
    signal: AbortSignal.timeout(180_000),
  });
  const type = response.headers.get("content-type") ?? "";
  if (!(response.ok && type.startsWith("image/x-bil"))) {
    throw new Error(`WMS ${layer} : HTTP ${response.status} ${type}`);
  }
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength !== width * height * 4) {
    throw new Error(`WMS ${layer} : taille inattendue ${buffer.byteLength}`);
  }
  return new Float32Array(buffer);
};

const fetchRaster = async (
  layer: string,
  w: number,
  s: number,
  e: number,
  n: number
): Promise<Raster> => {
  const width = Math.round((e - w) / SOURCE_RES_M);
  const height = Math.round((n - s) / SOURCE_RES_M);
  const data = new Float32Array(width * height);
  const tilesX = Math.ceil(width / TILE_PX);
  const tilesY = Math.ceil(height / TILE_PX);
  for (let ty = 0; ty < tilesY; ty += 1) {
    for (let tx = 0; tx < tilesX; tx += 1) {
      const x0 = tx * TILE_PX;
      const y0 = ty * TILE_PX;
      const tw = Math.min(TILE_PX, width - x0);
      const th = Math.min(TILE_PX, height - y0);
      // Séquentiel volontaire : ne pas surcharger le service public (IGN)
      // oxlint-disable-next-line no-await-in-loop
      const tile = await fetchTile(
        layer,
        w + x0 * SOURCE_RES_M,
        n - (y0 + th) * SOURCE_RES_M,
        w + (x0 + tw) * SOURCE_RES_M,
        n - y0 * SOURCE_RES_M
      );
      for (let row = 0; row < th; row += 1) {
        data.set(
          tile.subarray(row * tw, (row + 1) * tw),
          (y0 + row) * width + x0
        );
      }
    }
  }
  return { west: w, north: n, width, height, data };
};

const sampleRaster = (
  raster: Raster,
  [x, y]: [number, number]
): number | null => {
  // Centres de pixels décalés d'un demi-pas
  const fx = (x - raster.west) / SOURCE_RES_M - 0.5;
  const fy = (raster.north - y) / SOURCE_RES_M - 0.5;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  if (x0 < 0 || y0 < 0 || x0 + 1 >= raster.width || y0 + 1 >= raster.height) {
    return null;
  }
  const at = (cx: number, cy: number): number =>
    raster.data[cy * raster.width + cx] as number;
  const v = [at(x0, y0), at(x0 + 1, y0), at(x0, y0 + 1), at(x0 + 1, y0 + 1)];
  if (v.some((z) => z < NODATA_THRESHOLD)) {
    return null;
  }
  const tx = fx - x0;
  const ty = fy - y0;
  const [a, b, c, d] = v as [number, number, number, number];
  return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
};

export type Sampler = (point: LonLat) => number | null;

/** Charge l'altitude sur l'emprise d'un golf, avec repli RGE ALTI sur les trous de couverture LiDAR */
export const loadSampler = async (
  course: Course
): Promise<{ sample: Sampler; source: string }> => {
  const [w, s, e, n] = bbox([
    toL93([course.bbox[0], course.bbox[1]]),
    toL93([course.bbox[2], course.bbox[3]]),
    toL93([course.bbox[0], course.bbox[3]]),
    toL93([course.bbox[2], course.bbox[1]]),
  ] as LonLat[]);
  const extent = [
    snap(w - COURSE_MARGIN_M, -1),
    snap(s - COURSE_MARGIN_M, -1),
    snap(e + COURSE_MARGIN_M, 1),
    snap(n + COURSE_MARGIN_M, 1),
  ] as const;
  const lidar = await fetchRaster(LAYERS.lidar.name, ...extent);
  let missing = 0;
  for (const z of lidar.data) {
    if (z < NODATA_THRESHOLD) {
      missing += 1;
    }
  }
  if (missing === 0) {
    return {
      sample: (p) => sampleRaster(lidar, toL93(p)),
      source: LAYERS.lidar.label,
    };
  }
  const fallback = await fetchRaster(LAYERS.rgeAlti.name, ...extent);
  const share = missing / lidar.data.length;
  const source =
    share > 0.99
      ? LAYERS.rgeAlti.label
      : `${LAYERS.lidar.label}, complété par ${LAYERS.rgeAlti.label}`;
  return {
    sample: (p) => {
      const l93 = toL93(p);
      return sampleRaster(lidar, l93) ?? sampleRaster(fallback, l93);
    },
    source,
  };
};

const round1 = (v: number): number => Math.round(v * 10) / 10;

/** Grille régulière dans le repère local, de l'emprise donnée */
export const buildGrid = (
  sample: Sampler,
  points: LonLat[],
  step: number,
  margin: number
): ElevationGrid => {
  const [w, s, e, n] = bbox(points);
  const sw: LonLat = [w, s];
  const frame = localFrame(sw);
  const [width, height] = frame.toLocal([e, n]);
  const origin = frame.toLonLat([-margin, -margin]);
  // Tolérance : les conversions de coordonnées introduisent des écarts infimes
  const EPSILON = 1e-3;
  const cols = Math.ceil((width + 2 * margin) / step - EPSILON) + 1;
  const rows = Math.ceil((height + 2 * margin) / step - EPSILON) + 1;
  const originFrame = localFrame(origin);
  const raw: (number | null)[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      raw.push(sample(originFrame.toLonLat([c * step, r * step])));
    }
  }
  const known = raw.filter((v): v is number => v !== null);
  const base = known.length > 0 ? Math.floor(Math.min(...known)) : 0;
  return {
    origin,
    step,
    cols,
    rows,
    base,
    values: raw.map((v) => (v === null ? null : Math.round((v - base) * 100))),
  };
};

/** Pente du plan ajusté aux moindres carrés sur la surface du green */
export const greenSlope = (
  sample: Sampler,
  outline: Ring,
  center: LonLat
): GreenSlope | undefined => {
  const frame = localFrame(center);
  const [w, s, e, n] = bbox(outline);
  const [x0, y0] = frame.toLocal([w, s]);
  const [x1, y1] = frame.toLocal([e, n]);
  const pts: [number, number, number][] = [];
  for (let x = Math.floor(x0); x <= x1; x += SOURCE_RES_M) {
    for (let y = Math.floor(y0); y <= y1; y += SOURCE_RES_M) {
      const p = frame.toLonLat([x, y]);
      const z = pointInRing(p, outline) ? sample(p) : null;
      if (z !== null) {
        pts.push([x, y, z]);
      }
    }
  }
  const MIN_POINTS = 10;
  if (pts.length < MIN_POINTS) {
    return undefined;
  }
  // Moindres carrés z = a x + b y + c, données centrées
  let meanX = 0;
  let meanY = 0;
  let meanZ = 0;
  for (const [x, y, z] of pts) {
    meanX += x / pts.length;
    meanY += y / pts.length;
    meanZ += z / pts.length;
  }
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  let sxz = 0;
  let syz = 0;
  for (const [px, py, pz] of pts) {
    const x = px - meanX;
    const y = py - meanY;
    const z = pz - meanZ;
    sxx += x * x;
    sxy += x * y;
    syy += y * y;
    sxz += x * z;
    syz += y * z;
  }
  const det = sxx * syy - sxy * sxy;
  if (Math.abs(det) < 1e-9) {
    return undefined;
  }
  const a = (sxz * syy - syz * sxy) / det;
  const b = (syz * sxx - sxz * sxy) / det;
  return {
    percent: round1(Math.hypot(a, b) * 100),
    downhillAzimuth: Math.round(
      ((Math.atan2(-a, -b) * 180) / Math.PI + 360) % 360
    ),
  };
};

/** Ajoute altitude, profils, grilles et pentes à un golf */
export const addElevation = (
  course: Course,
  sample: Sampler,
  source: string
): Course => {
  const greens = course.greens.map((green) => {
    const elevation = sample(green.center);
    const slope = greenSlope(sample, green.outline, green.center);
    return {
      ...green,
      ...(elevation !== null && { elevation: round1(elevation) }),
      ...(slope && { slope }),
      grid: buildGrid(sample, green.outline, GREEN_STEP_M, GREEN_STEP_M),
    };
  });
  const tees = course.tees.map((tee) => {
    const elevation = sample(tee.position);
    return elevation === null ? tee : { ...tee, elevation: round1(elevation) };
  });
  const holes = course.holes.map((hole) => {
    const steps = Math.floor(hole.length / PROFILE_STEP_M);
    const profile: number[] = [];
    for (let i = 0; i <= steps; i += 1) {
      const z = sample(pointAlong(hole.line, i * PROFILE_STEP_M));
      profile.push(z === null ? Number.NaN : round1(z));
    }
    return {
      ...hole,
      profile: profile.some(Number.isNaN) ? [] : profile,
      corridor: buildGrid(
        sample,
        hole.line,
        CORRIDOR_STEP_M,
        CORRIDOR_MARGIN_M
      ),
    };
  });
  return { ...course, greens, tees, holes, elevationSource: source };
};
