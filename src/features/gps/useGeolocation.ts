import { useEffect, useState } from "react";

import type { LonLat } from "../courses/types";

export interface GpsFix {
  position: LonLat;
  /** Précision horizontale en mètres */
  accuracy: number;
  timestamp: number;
}

export type GpsState =
  | { status: "idle" | "waiting" | "unsupported" }
  | { status: "denied" | "error"; message: string }
  | { status: "ok"; fix: GpsFix };

/** Poids de la nouvelle position dans le lissage (F07 RG2) */
const SMOOTHING = 0.4;
/** Au-delà de ce saut, la position est prise telle quelle (changement de trou, voiturette) */
const JUMP_M = 25;
const MAX_AGE_MS = 5000;

const smooth = (previous: GpsFix | undefined, next: GpsFix): GpsFix => {
  if (!previous) {
    return next;
  }
  const [px, py] = previous.position;
  const [nx, ny] = next.position;
  // Écart approximatif en mètres, suffisant pour décider du lissage
  const meters = Math.hypot(
    (nx - px) * 111_320 * Math.cos((py * Math.PI) / 180),
    (ny - py) * 110_540
  );
  if (meters > JUMP_M) {
    return next;
  }
  return {
    ...next,
    position: [px + (nx - px) * SMOOTHING, py + (ny - py) * SMOOTHING],
  };
};

/**
 * Suivi GPS continu, activé seulement quand `enabled` est vrai (après action de l'utilisateur ou autorisation déjà donnée).
 */
export const useGeolocation = (enabled: boolean): GpsState => {
  const [state, setState] = useState<GpsState>(() =>
    navigator.geolocation ? { status: "idle" } : { status: "unsupported" }
  );

  useEffect(() => {
    if (!(enabled && navigator.geolocation)) {
      return;
    }
    let last: GpsFix | undefined;
    const id = navigator.geolocation.watchPosition(
      ({ coords, timestamp }) => {
        last = smooth(last, {
          position: [coords.longitude, coords.latitude],
          accuracy: coords.accuracy,
          timestamp,
        });
        setState({ status: "ok", fix: last });
      },
      (error) => {
        setState(
          error.code === error.PERMISSION_DENIED
            ? { status: "denied", message: "Localisation refusée." }
            : {
                status: "error",
                message: "Position indisponible pour le moment.",
              }
        );
      },
      { enableHighAccuracy: true, maximumAge: MAX_AGE_MS }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [enabled]);

  // Suivi demandé, première position pas encore reçue
  return enabled && state.status === "idle" ? { status: "waiting" } : state;
};
