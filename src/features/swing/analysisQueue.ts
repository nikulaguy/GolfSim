/**
 * File d'analyse des swings, indépendante des pages : l'analyse continue quand on navigue dans l'app.
 * Une analyse à la fois (un seul moteur de pose). Elle s'interrompt seulement si l'app est fermée ;
 * le swing reste alors « en attente » et l'analyse repart au prochain lancement.
 */
import { db } from "../../db";
import { analyzeSwing, detectView, framingIssues } from "./analysis";
import { loadPose, trimAround, updateSwing } from "./swings";

export interface AnalysisState {
  /** 0 pendant le chargement du moteur, puis la part des images analysées */
  progress: number;
  error: string | null;
}

type States = Readonly<Record<string, AnalysisState>>;

let states: States = {};
const listeners = new Set<() => void>();
const queue: string[] = [];
let running = false;

const setState = (id: string, next: AnalysisState | null): void => {
  const { [id]: _removed, ...rest } = states;
  states = next ? { ...rest, [id]: next } : rest;
  for (const listener of listeners) {
    listener();
  }
};

export const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const getStates = (): States => states;

const analyze = async (id: string): Promise<void> => {
  const swing = await db.swings.get(id);
  if (swing?.status !== "pending") {
    setState(id, null);
    return;
  }
  const settings = await db.settings.get("app");
  const hand = settings?.hand ?? "right";
  try {
    const { extractPoses } = await loadPose();
    const result = await extractPoses(
      swing.video,
      (progress) => setState(id, { progress, error: null }),
      new AbortController().signal
    );
    // L'angle détecté prime sur le choix fait à l'import : une vue erronée fausserait toutes les mesures
    const detected = detectView(result.frames, result.aspect) ?? swing.view;
    const analysis = analyzeSwing(result.frames, detected, hand, result.aspect);
    await updateSwing(id, {
      status: analysis ? "done" : "failed",
      view: detected,
      aspect: result.aspect,
      frames: result.frames,
      framing: [
        ...framingIssues(result.frames, result.brightness),
        ...(detected === swing.view
          ? []
          : [
              `Vidéo détectée ${detected === "face" ? "de face" : "de profil"} : l’analyse utilise cet angle.`,
            ]),
      ],
      analysis,
      trim: trimAround(analysis, result.duration),
    });
    setState(id, null);
  } catch (error) {
    setState(id, {
      progress: 0,
      error: error instanceof Error ? error.message : "Analyse impossible.",
    });
  }
};

const pump = async (): Promise<void> => {
  if (running) {
    return;
  }
  running = true;
  let id = queue.shift();
  while (id) {
    // Séquentiel : un seul moteur de pose à la fois
    // oxlint-disable-next-line no-await-in-loop
    await analyze(id);
    id = queue.shift();
  }
  running = false;
};

/** Ajoute un swing à la file ; sans effet s'il y est déjà ou s'il est en cours */
export const enqueue = (id: string): void => {
  const current = states[id];
  if (current && !current.error) {
    return;
  }
  setState(id, { progress: 0, error: null });
  queue.push(id);
  pump();
};
