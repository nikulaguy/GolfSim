import { db } from "../../db";
import type { ClubId } from "../settings/settings";
import type { PoseFrame, SwingAnalysis, SwingView } from "./analysis";
import type { CalibrationPoint } from "./ballFlight";

/** Durée analysée au maximum (F16 RG2) */
export const MAX_ANALYSIS_S = 10;

export type SwingStatus = "pending" | "done" | "failed";

/** Swing filmé ou importé, stocké uniquement sur l'appareil (F16 RG1) */
export interface Swing {
  id: string;
  createdAt: number;
  view: SwingView;
  club: ClubId | null;
  notes: string;
  video: Blob;
  /** Taille de la vidéo en octets */
  size: number;
  status: SwingStatus;
  /** Largeur / hauteur de la vidéo */
  aspect: number;
  /** Fenêtre lue, autour du swing (F16 RG2), en secondes */
  trim: { start: number; end: number } | null;
  frames: PoseFrame[];
  framing: string[];
  analysis: SwingAnalysis | null;
  /** Facteur de ralenti de la vidéo (F19) : 1 en temps réel. Absent sur les swings créés avant le jalon 7 */
  slowMotion?: number;
  /** Carry observé au practice et carry estimé sans calibration, en m (F19 RG2) */
  calibration?: CalibrationPoint | null;
}

export const createSwing = async (
  video: Blob,
  view: SwingView,
  club: ClubId | null
): Promise<string> => {
  const id = crypto.randomUUID();
  await db.swings.add({
    id,
    createdAt: Date.now(),
    view,
    club,
    notes: "",
    video,
    size: video.size,
    status: "pending",
    aspect: 1,
    trim: null,
    frames: [],
    framing: [],
    analysis: null,
  });
  return id;
};

export const updateSwing = async (
  id: string,
  changes: Partial<Swing>
): Promise<void> => {
  await db.swings.update(id, changes);
};

export const deleteSwing = async (id: string): Promise<void> => {
  await db.swings.delete(id);
};

/** Marge gardée avant l'adresse et après le finish */
const TRIM_MARGIN_S = 0.5;

export const trimAround = (
  analysis: SwingAnalysis | null,
  duration: number
): { start: number; end: number } | null =>
  analysis
    ? {
        start: Math.max(0, analysis.phases.address - TRIM_MARGIN_S),
        end: Math.min(duration, analysis.phases.finish + TRIM_MARGIN_S),
      }
    : null;

/** Taille lisible, en Mo */
export const formatSize = (bytes: number): string =>
  `${(bytes / 1_000_000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;

/** Moteur de pose chargé à la demande : il ne pèse pas sur le démarrage de l'app */
export const loadPose = (): Promise<typeof import("./pose")> =>
  import("./pose");
