export type ThemePreference = "system" | "light" | "dark" | "sun";
export type DistanceUnit = "m" | "yd";

export type Hand = "right" | "left";

/** Distance saisie pour un club (F03), en mètres */
export interface ClubDistance {
  club: ClubId;
  meters: number;
}

export const CLUBS = [
  { id: "driver", label: "Driver" },
  { id: "bois3", label: "Bois 3" },
  { id: "bois5", label: "Bois 5" },
  { id: "hybride", label: "Hybride" },
  { id: "fer4", label: "Fer 4" },
  { id: "fer5", label: "Fer 5" },
  { id: "fer6", label: "Fer 6" },
  { id: "fer7", label: "Fer 7" },
  { id: "fer8", label: "Fer 8" },
  { id: "fer9", label: "Fer 9" },
  { id: "pw", label: "Pitching wedge" },
  { id: "gw", label: "Gap wedge" },
  { id: "sw", label: "Sand wedge" },
  { id: "lw", label: "Lob wedge" },
] as const;

export type ClubId = (typeof CLUBS)[number]["id"];

export const clubLabel = (id: ClubId): string =>
  CLUBS.find((c) => c.id === id)?.label ?? id;

export interface Settings {
  /** Thème d'affichage, "sun" = plein soleil */
  theme: ThemePreference;
  /** Unité des distances */
  unit: DistanceUnit;
  /** Annonce vocale automatique au changement de trou (F15) */
  autoAnnounce: boolean;
  /** Mètres de distance ajoutés par mètre de dénivelé (F07 RG4) */
  playsLikeFactor: number;
  /** Écran maintenu allumé pendant une partie (F06 RG2) */
  keepAwake: boolean;
  /** Index du joueur (WHS), null si non renseigné */
  handicapIndex: number | null;
  /** Date du dernier export de sauvegarde (F14 RG1) */
  lastExportAt: number | null;
  /** Main dominante (F03 RG1, repères de l'analyse de swing) */
  hand: Hand;
  /** Départ habituel, proposé en premier à la préparation de partie */
  usualTee: string | null;
  /** Distances moyennes saisies par club (F03 RG2) */
  clubs: ClubDistance[];
}

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  unit: "m",
  autoAnnounce: false,
  playsLikeFactor: 1,
  keepAwake: true,
  handicapIndex: null,
  lastExportAt: null,
  hand: "right",
  usualTee: null,
  clubs: [],
};

export const PLAYS_LIKE_FACTOR = { min: 0, max: 2, step: 0.1 } as const;

/** Ramène le coefficient dans ses bornes, au dixième */
export const clampPlaysLikeFactor = (value: number): number => {
  if (Number.isNaN(value)) {
    return DEFAULT_SETTINGS.playsLikeFactor;
  }
  const clamped = Math.min(
    PLAYS_LIKE_FACTOR.max,
    Math.max(PLAYS_LIKE_FACTOR.min, value)
  );
  return Math.round(clamped * 10) / 10;
};
