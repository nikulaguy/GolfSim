import type { Badge } from "@frontguys/ds";
import type { ComponentProps } from "react";

import type { CoverageStatus } from "./types";

/*
 * Variantes limitées à primary et invert : en thème sombre, les variantes alternate du Badge (DS 4.3.0)
 * gardent un texte clair sur fond clair (contraste insuffisant, RGAA 3.2). Le libellé distingue les statuts.
 */

export const STATUS: Record<
  CoverageStatus,
  {
    label: string;
    variant: ComponentProps<typeof Badge>["variant"];
    explanation: string;
  }
> = {
  complete: {
    label: "Complet",
    variant: "primary",
    explanation:
      "Trous et greens cartographiés : toutes les distances sont disponibles.",
  },
  partial: {
    label: "Partiel",
    variant: "invert",
    explanation:
      "Cartographie incomplète : seules les distances calculables s’affichent.",
  },
  missing: {
    label: "Absent",
    variant: "invert",
    explanation:
      "Aucun trou cartographié : partie en mode score seul, sans distances.",
  },
};
