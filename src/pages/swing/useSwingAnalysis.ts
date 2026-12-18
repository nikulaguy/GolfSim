import { useEffect, useSyncExternalStore } from "react";

import {
  enqueue,
  getStates,
  subscribe,
} from "../../features/swing/analysisQueue";
import type { AnalysisState } from "../../features/swing/analysisQueue";

/** Avancement de l'analyse d'un swing, null s'il n'est pas dans la file */
export const useSwingProgress = (id: string): AnalysisState | null =>
  useSyncExternalStore(subscribe, () => getStates()[id] ?? null);

/** Met en file les swings en attente : l'analyse tourne quelle que soit la page affichée */
export const useAnalysisQueue = (pendingIds: string[]): void => {
  const key = pendingIds.join(",");
  useEffect(() => {
    for (const id of key.split(",").filter(Boolean)) {
      enqueue(id);
    }
  }, [key]);
};

export { enqueue as retryAnalysis } from "../../features/swing/analysisQueue";
