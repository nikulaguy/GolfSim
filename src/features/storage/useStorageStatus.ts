import { useCallback, useEffect, useState } from "react";

export interface StorageStatus {
  /** undefined tant que l'état n'est pas connu ou si l'API est absente */
  persisted?: boolean;
  usage?: number;
  quota?: number;
}

const readStorageStatus = async (): Promise<StorageStatus> => {
  const { storage } = navigator;
  if (!storage?.estimate) {
    return {};
  }
  const [persisted, estimate] = await Promise.all([
    storage.persisted?.() ?? Promise.resolve(undefined),
    storage.estimate(),
  ]);
  return { persisted, usage: estimate.usage, quota: estimate.quota };
};

/** Stockage persistant (F01, risque d'effacement des données navigateur) */
export const useStorageStatus = (): {
  status: StorageStatus;
  requestPersistence: () => Promise<void>;
} => {
  const [status, setStatus] = useState<StorageStatus>({});

  useEffect(() => {
    let active = true;
    const load = async (): Promise<void> => {
      const next = await readStorageStatus();
      if (active) {
        setStatus(next);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const requestPersistence = useCallback(async () => {
    await navigator.storage?.persist?.();
    setStatus(await readStorageStatus());
  }, []);

  return { status, requestPersistence };
};
