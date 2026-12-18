import { PoseLandmarker } from "@mediapipe/tasks-vision";
import wasmLoaderPath from "@mediapipe/tasks-vision/vision_wasm_internal.js?url";
import wasmBinaryPath from "@mediapipe/tasks-vision/vision_wasm_internal.wasm?url";

import type { Landmark, PoseFrame } from "./analysis";
import { MAX_ANALYSIS_S } from "./swings";

/** Modèle MediaPipe Pose Landmarker (full), servi par l'app : aucune vidéo ne quitte l'appareil */
const MODEL_PATH = `${import.meta.env.BASE_URL}models/pose_landmarker_full.task`;
/** Pas d'analyse : 30 images par seconde de vidéo */
const STEP_S = 1 / 30;
/** Premier passage rapide pour repérer le swing dans une vidéo longue */
const COARSE_STEP_S = 0.1;
/** Fenêtre gardée autour du pic de vitesse des mains, avant et après */
const WINDOW_BEFORE_S = 6;
const SAMPLE_SIZE = 32;
const LUMA = [0.2126, 0.7152, 0.0722] as const;
const CHANNEL_MAX = 255;

let landmarker: Promise<PoseLandmarker> | null = null;

const create = (delegate: "GPU" | "CPU"): Promise<PoseLandmarker> =>
  PoseLandmarker.createFromOptions(
    { wasmLoaderPath, wasmBinaryPath },
    {
      baseOptions: { modelAssetPath: MODEL_PATH, delegate },
      runningMode: "VIDEO",
      numPoses: 1,
    }
  );

/** Chargé une seule fois ; repli sur le processeur si le GPU n'est pas disponible */
const getLandmarker = (): Promise<PoseLandmarker> => {
  landmarker ??= create("GPU").catch(() => create("CPU"));
  return landmarker;
};

const loadVideo = async (blob: Blob): Promise<HTMLVideoElement> => {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = URL.createObjectURL(blob);
  // Événements DOM convertis en promesse
  // oxlint-disable-next-line promise/avoid-new
  await new Promise<void>((resolve, reject) => {
    video.addEventListener("loadeddata", () => resolve(), { once: true });
    video.addEventListener(
      "error",
      () => reject(new Error("Vidéo illisible sur cet appareil.")),
      {
        once: true,
      }
    );
  });
  return video;
};

const seek = (video: HTMLVideoElement, t: number): Promise<void> =>
  // oxlint-disable-next-line promise/avoid-new
  new Promise((resolve) => {
    video.addEventListener("seeked", () => resolve(), { once: true });
    video.currentTime = t;
  });

/** Luminosité moyenne (0 à 1) de l'image affichée */
const brightnessOf = (video: HTMLVideoElement): number | null => {
  const canvas = document.createElement("canvas");
  canvas.width = SAMPLE_SIZE;
  canvas.height = SAMPLE_SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return null;
  }
  ctx.drawImage(video, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
  const { data } = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    sum +=
      LUMA[0] * (data[i] ?? 0) +
      LUMA[1] * (data[i + 1] ?? 0) +
      LUMA[2] * (data[i + 2] ?? 0);
  }
  return sum / (data.length / 4) / CHANNEL_MAX;
};

const toLandmarks = (
  points: { x: number; y: number; z: number; visibility: number }[] | undefined
): Landmark[] | null =>
  points
    ? points.map((p) => ({ x: p.x, y: p.y, z: p.z, v: p.visibility }))
    : null;

export interface Extraction {
  frames: PoseFrame[];
  aspect: number;
  duration: number;
  brightness: number | null;
}

/**
 * Détecte la pose image par image (F17), 100 % sur l'appareil.
 * Au-delà de 10 s (F16 RG2), un premier passage repère le geste le plus rapide, puis seules 10 s autour sont analysées.
 */
export const extractPoses = async (
  blob: Blob,
  onProgress: (ratio: number) => void,
  signal: AbortSignal
): Promise<Extraction> => {
  const [model, video] = await Promise.all([getLandmarker(), loadVideo(blob)]);
  let clock = performance.now();
  const detect = async (t: number): Promise<PoseFrame> => {
    await seek(video, t);
    // Horodatage strictement croissant exigé par le mode vidéo
    clock = Math.max(clock + 1, performance.now());
    const result = model.detectForVideo(video, clock);
    return {
      t,
      image: toLandmarks(result.landmarks[0]),
      world: toLandmarks(result.worldLandmarks[0]),
    };
  };
  try {
    const { duration } = video;
    let from = 0;
    let to = Math.min(duration, MAX_ANALYSIS_S);
    if (duration > MAX_ANALYSIS_S) {
      const coarse: PoseFrame[] = [];
      for (let t = 0; t < duration; t += COARSE_STEP_S) {
        signal.throwIfAborted();
        // Séquentiel : un seul élément vidéo, une image à la fois
        // oxlint-disable-next-line no-await-in-loop
        coarse.push(await detect(t));
        onProgress((t / duration) * 0.3);
      }
      const peak = fastestHands(coarse);
      from = Math.max(0, peak - WINDOW_BEFORE_S);
      to = Math.min(duration, from + MAX_ANALYSIS_S);
    }
    const frames: PoseFrame[] = [];
    let brightness: number | null = null;
    const offset = duration > MAX_ANALYSIS_S ? 0.3 : 0;
    for (let t = from; t <= to; t += STEP_S) {
      signal.throwIfAborted();
      // Séquentiel : un seul élément vidéo, une image à la fois
      // oxlint-disable-next-line no-await-in-loop
      frames.push(await detect(t));
      brightness ??= brightnessOf(video);
      onProgress(offset + ((t - from) / (to - from)) * (1 - offset));
    }
    return {
      frames,
      aspect: video.videoWidth / video.videoHeight || 1,
      duration,
      brightness,
    };
  } finally {
    URL.revokeObjectURL(video.src);
  }
};

/** Temps du déplacement des mains le plus rapide */
const fastestHands = (frames: PoseFrame[]): number => {
  let best = 0;
  let bestT = 0;
  for (let i = 1; i < frames.length; i += 1) {
    const a = frames[i - 1]?.image;
    const b = frames[i]?.image;
    if (a && b) {
      const d = Math.hypot(
        (b[15]?.x ?? 0) - (a[15]?.x ?? 0),
        (b[15]?.y ?? 0) - (a[15]?.y ?? 0)
      );
      if (d > best) {
        best = d;
        bestT = frames[i]?.t ?? 0;
      }
    }
  }
  return bestT;
};
