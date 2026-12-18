import type { ReactElement } from "react";
import { Outlet } from "react-router";

import { Flag } from "../assets/icons/Flag/Flag";
import { Gear } from "../assets/icons/Gear/Gear";
import { History } from "../assets/icons/History/History";
import { Video } from "../assets/icons/Video/Video";
import { SkipLink } from "../components/SkipLink/SkipLink";
import { StatusBanner } from "../components/StatusBanner/StatusBanner";
import { TabBar } from "../components/TabBar/TabBar";
import type { TabBarItem } from "../components/TabBar/TabBar";
import { useOnline } from "../features/network/useOnline";
import { SwingAnalysisRunner } from "./SwingAnalysisRunner";
import { UpdatePrompt } from "./UpdatePrompt";

import styles from "./AppShell.module.css";

const NAV_ITEMS: TabBarItem[] = [
  { to: "/", label: "Jouer", icon: <Flag />, end: true },
  { to: "/swing", label: "Swing", icon: <Video /> },
  { to: "/historique", label: "Historique", icon: <History /> },
  { to: "/reglages", label: "Réglages", icon: <Gear /> },
];

/** Gabarit commun : bandeaux d'état, contenu principal, navigation basse */
export const AppShell = (): ReactElement => {
  const online = useOnline();
  return (
    <>
      <SkipLink href="#contenu">Aller au contenu</SkipLink>
      {!online && (
        <StatusBanner
          message="Hors ligne. Les golfs téléchargés restent disponibles."
          tone="warning"
        />
      )}
      <UpdatePrompt />
      <SwingAnalysisRunner />
      <main className={styles.main} id="contenu">
        <Outlet />
      </main>
      <TabBar aria-label="Navigation principale" items={NAV_ITEMS} />
    </>
  );
};
