import type { LonLat } from "../courses/types";

/** Orthophotos IGN (Géoplateforme, licence ouverte Etalab), tuiles Web Mercator */
export const ORTHO_CACHE = "ign-ortho";
export const ORTHO_ZOOM = 18;
export const ORTHO_ATTRIBUTION = "Photos aériennes © IGN";
/** Taille moyenne observée d'une tuile JPEG à ce zoom, pour l'estimation affichée */
export const AVERAGE_TILE_BYTES = 10_000;

export interface Tile {
  x: number;
  y: number;
  z: number;
}

const toTileX = (lon: number, z: number): number =>
  ((lon + 180) / 360) * 2 ** z;
const toTileY = (lat: number, z: number): number =>
  ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * 2 ** z;

/** Coin nord-ouest d'une tuile */
export const tileOrigin = ({ x, y, z }: Tile): LonLat => {
  const n = 2 ** z;
  const lon = (x / n) * 360 - 180;
  const lat =
    (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
  return [lon, lat];
};

/** Tuiles couvrant une emprise [ouest, sud, est, nord] */
export const tilesForBbox = (
  [west, south, east, north]: [number, number, number, number],
  z = ORTHO_ZOOM
): Tile[] => {
  const tiles: Tile[] = [];
  const x0 = Math.floor(toTileX(west, z));
  const x1 = Math.floor(toTileX(east, z));
  const y0 = Math.floor(toTileY(north, z));
  const y1 = Math.floor(toTileY(south, z));
  for (let x = x0; x <= x1; x += 1) {
    for (let y = y0; y <= y1; y += 1) {
      tiles.push({ x, y, z });
    }
  }
  return tiles;
};

export const tileUrl = ({ x, y, z }: Tile): string =>
  `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX=${z}&TILECOL=${x}&TILEROW=${y}&FORMAT=image/jpeg`;

const CONCURRENCY = 6;

/** Télécharge les tuiles dans le cache lu par le service worker ; `onProgress` reçoit le nombre de tuiles prêtes */
export const downloadTiles = async (
  tiles: Tile[],
  onProgress: (done: number) => void
): Promise<void> => {
  const cache = await caches.open(ORTHO_CACHE);
  let done = 0;
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < tiles.length) {
      const tile = tiles[next] as Tile;
      next += 1;
      const url = tileUrl(tile);
      // Séquentiel par worker pour limiter la charge sur le serveur IGN
      // oxlint-disable-next-line no-await-in-loop
      if (!(await cache.match(url))) {
        // oxlint-disable-next-line no-await-in-loop
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`Tuile indisponible (${response.status})`);
        }
        // oxlint-disable-next-line no-await-in-loop
        await cache.put(url, response);
      }
      done += 1;
      onProgress(done);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
};

export const removeTiles = async (tiles: Tile[]): Promise<void> => {
  const cache = await caches.open(ORTHO_CACHE);
  await Promise.all(tiles.map((tile) => cache.delete(tileUrl(tile))));
};
