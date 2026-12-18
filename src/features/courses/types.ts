/**
 * Format des données parcours servies en statique (public/courses).
 * Coordonnées en [longitude, latitude] (ordre GeoJSON), WGS84.
 */
export type LonLat = [number, number];
export type Ring = LonLat[];

export type CoverageStatus = "complete" | "partial" | "missing";

export type HazardKind = "bunker" | "water" | "lateral_water" | "out_of_bounds";

/** Grille d'altitude dans un repère local Est/Nord centré sur `origin` */
export interface ElevationGrid {
  /** Coin sud-ouest de la grille */
  origin: LonLat;
  /** Pas en mètres */
  step: number;
  cols: number;
  rows: number;
  /** Altitude de référence en mètres */
  base: number;
  /** Écarts à `base` en centimètres, ligne par ligne du sud au nord, null si inconnu */
  values: (number | null)[];
}

export interface GreenSlope {
  /** Pente moyenne du plan ajusté, en pour cent */
  percent: number;
  /** Direction de la descente, en degrés depuis le nord, sens horaire */
  downhillAzimuth: number;
}

export interface Green {
  id: string;
  outline: Ring;
  center: LonLat;
  /** Altitude du centre en mètres */
  elevation?: number;
  slope?: GreenSlope;
  grid?: ElevationGrid;
}

export interface Tee {
  id: string;
  position: LonLat;
  outline?: Ring;
  /** Couleur ou nom du départ, si cartographié */
  label?: string;
  elevation?: number;
}

export interface Hazard {
  id: string;
  kind: HazardKind;
  outline: Ring;
}

export interface Hole {
  id: string;
  /** Numéro du trou (tag `ref`), null si absent */
  ref: number | null;
  par: number | null;
  handicap: number | null;
  /** Nom de la boucle, si cartographié (`golf:course:name`) */
  loop?: string;
  /** Ligne de jeu, du départ au green */
  line: LonLat[];
  /** Longueur de la ligne de jeu en mètres */
  length: number;
  greenId: string | null;
  teeIds: string[];
  /** Obstacles à moins de 60 m de la ligne de jeu */
  hazardIds: string[];
  /** Profil d'altitude le long de la ligne, un point tous les 5 m, en mètres */
  profile?: number[];
  /** Grille d'altitude du couloir du trou, pas de 5 m */
  corridor?: ElevationGrid;
}

export interface Course {
  id: string;
  osmId: string;
  name: string;
  city?: string;
  center: LonLat;
  /** [ouest, sud, est, nord] */
  bbox: [number, number, number, number];
  status: CoverageStatus;
  holes: Hole[];
  greens: Green[];
  tees: Tee[];
  hazards: Hazard[];
  fairways: Ring[];
  /** Date des données OSM (ISO) */
  osmDate: string;
  /** Source de l'altitude, absente si non calculée */
  elevationSource?: string;
}

export interface CourseSummary {
  id: string;
  osmId: string;
  name: string;
  city?: string;
  center: LonLat;
  status: CoverageStatus;
  holeCount: number;
  holesWithGreen: number;
  /** Taille du fichier détaillé en octets */
  size: number;
}

export interface CourseIndex {
  generatedAt: string;
  courses: CourseSummary[];
}
