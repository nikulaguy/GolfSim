import { Button } from "@frontguys/ds";
import type { ReactElement } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";

import { StatusBanner } from "../components/StatusBanner/StatusBanner";

/**
 * Nouvelle version disponible (F01 RG4) : message non bloquant, mise à jour au choix.
 * À partir du jalon 3, masqué pendant une partie en cours.
 */
export const UpdatePrompt = (): ReactElement | null => {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) {
    return null;
  }

  return (
    <StatusBanner
      actions={
        <>
          <Button onClick={() => updateServiceWorker(true)}>
            Mettre à jour
          </Button>
          <Button
            onClick={() => setNeedRefresh(false)}

            variant="ghost"
          >
            Plus tard
          </Button>
        </>
      }
      message="Une nouvelle version de l’app est disponible."
    />
  );
};
