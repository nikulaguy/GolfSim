import { useLiveQuery } from "dexie-react-hooks";

import { db } from "../db";
import { useAnalysisQueue } from "../pages/swing/useSwingAnalysis";

/** Analyse les swings en attente en tâche de fond, sur toutes les pages (y compris après un redémarrage) */
export const SwingAnalysisRunner = (): null => {
  const pending = useLiveQuery(
    () => db.swings.filter((s) => s.status === "pending").primaryKeys(),
    [],
    []
  );
  useAnalysisQueue(pending);
  return null;
};
