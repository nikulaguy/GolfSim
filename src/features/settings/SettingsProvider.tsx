import type { ReactElement, ReactNode } from "react";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { db } from "../../db";
import { DEFAULT_SETTINGS } from "./settings";
import type { Settings } from "./settings";

interface SettingsContextValue {
  settings: Settings;
  /** true une fois les réglages lus en base */
  ready: boolean;
  update: (patch: Partial<Settings>) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

const applyTheme = (theme: Settings["theme"]): void => {
  const root = document.documentElement;
  if (theme === "system") {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = theme;
  }
};

interface SettingsProviderProps {
  children: ReactNode;
}

export const SettingsProvider = ({
  children,
}: SettingsProviderProps): ReactElement => {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async (): Promise<void> => {
      const stored = await db.settings.get("app");
      if (active) {
        if (stored) {
          const { id: _id, ...rest } = stored;
          setSettings({ ...DEFAULT_SETTINGS, ...rest });
        }
        setReady(true);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    applyTheme(settings.theme);
  }, [settings.theme]);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((current) => {
      const next = { ...current, ...patch };
      db.settings.put({ id: "app", ...next });
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ settings, ready, update }),
    [settings, ready, update]
  );

  return <SettingsContext value={value}>{children}</SettingsContext>;
};

export const useSettings = (): SettingsContextValue => {
  const context = use(SettingsContext);
  if (!context) {
    throw new Error("useSettings doit être utilisé dans <SettingsProvider>");
  }
  return context;
};
