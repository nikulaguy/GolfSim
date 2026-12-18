/**
 * Estimations de balle (F19) à partir de la vitesse des mains mesurée sur la vidéo.
 * Ces chiffres ne remplacent pas un radar : voir docs/swing-regles.md, section F19.
 */
import type { ClubId } from "../settings/settings";
import { LM } from "./analysis";
import type { Landmark, PoseFrame, SwingAnalysis } from "./analysis";

/**
 * Rapport vitesse de club / vitesse des mains : 98 mph de club pour 20 mph de mains chez un joueur moyen
 * de 5 à 12 de handicap (mesures PING Enso, golf.com). Valeur relevée au driver.
 */
export const LEVER_RATIO = 98 / 20;

const MPH_TO_MS = 0.44704;
const YARD_TO_M = 0.9144;

/**
 * Moyennes PGA Tour publiées par TrackMan (version yards) : vitesse de balle (mph), facteur de smash, carry (yards).
 * Le rapport carry / vitesse de balle sert de modèle balistique simple. Pas de donnée pour les wedges au-delà du PW.
 */
const TOUR: Partial<
  Record<ClubId, { ballMph: number; smash: number; carryYd: number }>
> = {
  driver: { ballMph: 167, smash: 1.48, carryYd: 275 },
  bois3: { ballMph: 158, smash: 1.48, carryYd: 243 },
  bois5: { ballMph: 152, smash: 1.47, carryYd: 230 },
  hybride: { ballMph: 146, smash: 1.46, carryYd: 225 },
  fer4: { ballMph: 137, smash: 1.43, carryYd: 203 },
  fer5: { ballMph: 132, smash: 1.41, carryYd: 194 },
  fer6: { ballMph: 127, smash: 1.38, carryYd: 183 },
  fer7: { ballMph: 120, smash: 1.33, carryYd: 172 },
  fer8: { ballMph: 115, smash: 1.32, carryYd: 160 },
  fer9: { ballMph: 109, smash: 1.28, carryYd: 148 },
  pw: { ballMph: 102, smash: 1.23, carryYd: 136 },
};

export const hasBallModel = (club: ClubId | null): club is ClubId =>
  !!club && club in TOUR;

/** Fourchette affichée (RG1), en part de la valeur : sans calibration, puis calibrée */
export const SPREAD_RAW = 0.2;
export const SPREAD_CALIBRATED = 0.1;
/** Écart moyen maximal entre carry estimés et observés au-delà duquel rien n'est affiché (RG3) */
export const MAX_CALIBRATION_ERROR = 0.15;

const MIN_VISIBILITY = 0.5;

/**
 * Vitesse maximale des mains (m/s) entre le haut du backswing et l'impact, d'après les points 3D en mètres.
 * slowMotion : facteur de ralenti de la vidéo (1 en temps réel, 4 pour un 120 i/s lu à 30 i/s).
 */
export const peakHandSpeed = (
  frames: PoseFrame[],
  analysis: SwingAnalysis,
  slowMotion: number
): number | null => {
  const { top, impact } = analysis.phases;
  const window = frames.filter((f) => f.t >= top && f.t <= impact && f.world);
  let best: number | null = null;
  for (let i = 1; i < window.length; i += 1) {
    const a = window[i - 1] as PoseFrame;
    const b = window[i] as PoseFrame;
    const pa = handsOf(a.world as Landmark[]);
    const pb = handsOf(b.world as Landmark[]);
    const dt = (b.t - a.t) / slowMotion;
    if (pa && pb && dt > 0) {
      const speed = Math.hypot(pb.x - pa.x, pb.y - pa.y, pb.z - pa.z) / dt;
      best = Math.max(best ?? 0, speed);
    }
  }
  return best;
};

const handsOf = (
  lm: Landmark[]
): { x: number; y: number; z: number } | null => {
  const l = lm[LM.leftWrist];
  const r = lm[LM.rightWrist];
  if (!(l && r) || Math.min(l.v, r.v) < MIN_VISIBILITY) {
    return null;
  }
  return { x: (l.x + r.x) / 2, y: (l.y + r.y) / 2, z: (l.z + r.z) / 2 };
};

export interface BallEstimate {
  /** m/s */
  handSpeed: number;
  /** m/s */
  clubSpeed: number;
  /** m/s */
  ballSpeed: number;
  /** m */
  carry: number;
}

/** Estimation brute, sans calibration */
export const estimateBall = (
  handSpeed: number,
  club: ClubId
): BallEstimate | null => {
  const tour = TOUR[club];
  if (!tour) {
    return null;
  }
  const clubSpeed = handSpeed * LEVER_RATIO;
  const ballSpeed = clubSpeed * tour.smash;
  const carryPerBallSpeed =
    (tour.carryYd * YARD_TO_M) / (tour.ballMph * MPH_TO_MS);
  return {
    handSpeed,
    clubSpeed,
    ballSpeed,
    carry: ballSpeed * carryPerBallSpeed,
  };
};

export interface CalibrationPoint {
  /** Carry estimé sans calibration, en m */
  estimated: number;
  /** Carry observé au practice, en m */
  observed: number;
}

export interface Calibration {
  /** Coefficient appliqué aux estimations, 1 sans calibration */
  factor: number;
  /** Écart moyen relatif après calibration, null avec moins de 2 mesures */
  error: number | null;
  count: number;
}

const median = (values: number[]): number => {
  const sorted = values.toSorted((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? (sorted[mid] as number)
    : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
};

/** Calibration (RG2) : médiane des rapports observé / estimé */
export const calibrate = (points: CalibrationPoint[]): Calibration => {
  const valid = points.filter((p) => p.estimated > 0 && p.observed > 0);
  if (valid.length === 0) {
    return { factor: 1, error: null, count: 0 };
  }
  const factor = median(valid.map((p) => p.observed / p.estimated));
  const error =
    valid.length < 2
      ? null
      : valid.reduce(
          (sum, p) =>
            sum + Math.abs(p.estimated * factor - p.observed) / p.observed,
          0
        ) / valid.length;
  return { factor, error, count: valid.length };
};

/** Coefficient de calibration admis : au-delà, le modèle ne correspond pas à tes coups */
export const CALIBRATION_FACTOR_RANGE = [0.5, 2] as const;
/** Vitesse des mains en dessous de laquelle le geste n'est pas un swing complet (m/s) */
export const MIN_HAND_SPEED = 3;

/** Valeurs affichables (RG3) : masquées si la calibration montre un écart trop grand */
export const isReliable = (calibration: Calibration): boolean =>
  calibration.factor >= CALIBRATION_FACTOR_RANGE[0] &&
  calibration.factor <= CALIBRATION_FACTOR_RANGE[1] &&
  (calibration.error === null || calibration.error <= MAX_CALIBRATION_ERROR);

export const applyCalibration = (
  estimate: BallEstimate,
  calibration: Calibration
): BallEstimate => ({
  handSpeed: estimate.handSpeed,
  clubSpeed: estimate.clubSpeed * calibration.factor,
  ballSpeed: estimate.ballSpeed * calibration.factor,
  carry: estimate.carry * calibration.factor,
});

/** Fourchette [bas, haut] autour d'une valeur */
export const range = (value: number, calibrated: boolean): [number, number] => {
  const spread = calibrated ? SPREAD_CALIBRATED : SPREAD_RAW;
  return [value * (1 - spread), value * (1 + spread)];
};
