import type { ReactElement, ReactNode } from "react";

import { Announcer } from "../components/Announcer/Announcer";
import { SettingsProvider } from "../features/settings/SettingsProvider";

interface ProvidersProps {
  children: ReactNode;
}

export const Providers = ({ children }: ProvidersProps): ReactElement => (
  <SettingsProvider>
    <Announcer>{children}</Announcer>
  </SettingsProvider>
);
