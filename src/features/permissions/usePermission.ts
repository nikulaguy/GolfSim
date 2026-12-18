import { useCallback, useEffect, useState } from "react";

export type PermissionKind = "geolocation" | "camera";
/** "unsupported" : l'API est absente ; "unknown" : le navigateur ne permet pas de lire l'état */
export type PermissionStatusValue = PermissionState | "unknown" | "unsupported";

const isSupported = (kind: PermissionKind): boolean => {
  if (kind === "geolocation") {
    return "geolocation" in navigator;
  }
  return Boolean(navigator.mediaDevices?.getUserMedia);
};

const GEOLOCATION_TIMEOUT_MS = 15_000;

const requestGeolocation = (): Promise<void> =>
  // API à callbacks : la promesse est le seul moyen de l'attendre
  // oxlint-disable-next-line promise/avoid-new
  new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(() => resolve(), reject, {
      enableHighAccuracy: true,
      timeout: GEOLOCATION_TIMEOUT_MS,
    });
  });

const requestCamera = async (): Promise<void> => {
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
  for (const track of stream.getTracks()) {
    track.stop();
  }
};

/**
 * État d'une autorisation et demande au moment du besoin (F02).
 * La demande système n'est jamais déclenchée sans action de l'utilisateur.
 */
export const usePermission = (
  kind: PermissionKind
): { status: PermissionStatusValue; request: () => Promise<void> } => {
  const [status, setStatus] = useState<PermissionStatusValue>(() =>
    isSupported(kind) ? "unknown" : "unsupported"
  );

  useEffect(() => {
    if (!(isSupported(kind) && navigator.permissions?.query)) {
      return;
    }
    let permission: PermissionStatus | undefined;
    const sync = (): void => {
      if (permission) {
        setStatus(permission.state);
      }
    };
    const watch = async (): Promise<void> => {
      try {
        permission = await navigator.permissions.query({
          name: kind as PermissionName,
        });
        sync();
        permission.addEventListener("change", sync);
      } catch {
        // Certains navigateurs (Safari, Firefox) ne savent pas interroger "camera" : l'état reste inconnu
      }
    };
    watch();
    return () => permission?.removeEventListener("change", sync);
  }, [kind]);

  const request = useCallback(async () => {
    try {
      await (kind === "geolocation" ? requestGeolocation() : requestCamera());
      setStatus("granted");
    } catch {
      setStatus("denied");
    }
  }, [kind]);

  return { status, request };
};
