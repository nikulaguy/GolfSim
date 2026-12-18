import { clubLabel } from "../../features/settings/settings";
import type { SwingView } from "../../features/swing/analysis";
import type { Swing } from "../../features/swing/swings";

export const VIEW_LABEL: Record<SwingView, string> = {
  face: "Vue de face",
  profil: "Vue de profil",
};

export const swingDate = (timestamp: number): string =>
  new Date(timestamp).toLocaleString("fr-FR", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });

/** Titre d'un swing : date et heure */
export const swingTitle = (swing: Pick<Swing, "createdAt">): string =>
  `Swing du ${swingDate(swing.createdAt)}`;

/** Ligne de détail : vue, club */
export const swingMeta = (swing: Pick<Swing, "view" | "club">): string =>
  [VIEW_LABEL[swing.view], swing.club ? clubLabel(swing.club) : null]
    .filter(Boolean)
    .join(" · ");
