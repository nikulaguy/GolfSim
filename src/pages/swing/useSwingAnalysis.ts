import { useEffect, useState } from "react";

import { useSettings } from "../../features/settings/SettingsProvider";
import {
  analyzeSwing,
  detectView,
  framingIssues,
} from "../../features/swing/analysis";
import { loadPose, trimAround, updateSwing } from "../../features/swing/swings";
import type { Swing } from "../../features/swing/swings";

export interface AnalysisRun {
  progress: number | null;
  error: string | null;
  retry: () => void;
}

/** Lance l'analyse d'un swing en attente (F17) et enregistre le résultat */
export const useSwingAnalysis = (swing: Swing | undefined): AnalysisRun => {
  const { settings } = useSettings();
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const pending = swing?.status === "pending";
  const id = swing?.id;
  const video = swing?.video;
  const view = swing?.view;

  useEffect(() => {
    if (!(pending && id && video && view)) {
      return;
    }
    const controller = new AbortController();
    const run = async (): Promise<void> => {
      setError(null);
      setProgress(0);
      try {
        const { extractPoses } = await loadPose();
        const result = await extractPoses(
          video,
          setProgress,
          controller.signal
        );
        // L'angle détecté prime sur le choix fait à l'import : une vue erronée fausserait toutes les mesures
        const detected = detectView(result.frames, result.aspect) ?? view;
        const analysis = analyzeSwing(
          result.frames,
          detected,
          settings.hand,
          result.aspect
        );
        await updateSwing(id, {
          status: analysis ? "done" : "failed",
          view: detected,
          aspect: result.aspect,
          frames: result.frames,
          framing: [
            ...framingIssues(result.frames, result.brightness),
            ...(detected === view
              ? []
              : [
                  `Vidéo détectée ${detected === "face" ? "de face" : "de profil"} : l’analyse utilise cet angle.`,
                ]),
          ],
          analysis,
          trim: trimAround(analysis, result.duration),
        });
        setProgress(null);
      } catch (error_) {
        setProgress(null);
        if (!controller.signal.aborted) {
          setError(
            error_ instanceof Error ? error_.message : "Analyse impossible."
          );
        }
      }
    };
    run();
    return () => controller.abort();
    // attempt relance l'analyse après une erreur
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [pending, id, video, view, settings.hand, attempt]);

  return { progress, error, retry: () => setAttempt((n) => n + 1) };
};
