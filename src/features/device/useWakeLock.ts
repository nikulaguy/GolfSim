import { useEffect } from "react";

/** Évite la mise en veille de l'écran pendant une partie (F06 RG2) */
export const useWakeLock = (active: boolean): void => {
  useEffect(() => {
    if (!(active && "wakeLock" in navigator)) {
      return;
    }
    let sentinel: WakeLockSentinel | undefined;
    let released = false;
    const acquire = async (): Promise<void> => {
      try {
        sentinel = await navigator.wakeLock.request("screen");
        if (released) {
          await sentinel.release();
        }
      } catch {
        // Refus du navigateur (économie d'énergie) : l'écran pourra se verrouiller
      }
    };
    // Le verrou est perdu quand l'app passe en arrière-plan : on le reprend au retour
    const onVisible = (): void => {
      if (document.visibilityState === "visible") {
        acquire();
      }
    };
    acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      released = true;
      document.removeEventListener("visibilitychange", onVisible);
      sentinel?.release();
    };
  }, [active]);
};
