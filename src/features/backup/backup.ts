import { db } from "../../db";
import type { CourseSetup, Favorite, Round } from "../play/round";
import { DEFAULT_SETTINGS } from "../settings/settings";
import type { Settings } from "../settings/settings";
import type { Shot } from "../shots/shots";

/** Format de sauvegarde (F14) : tout sauf les vidéos */
export interface Backup {
  app: "simgolf";
  version: 1;
  exportedAt: string;
  settings: Settings;
  rounds: Round[];
  courseSetups: CourseSetup[];
  favorites: Favorite[];
  /** Coups mesurés (F09), absent des sauvegardes antérieures */
  shots?: Shot[];
}

/** F14 RG1 : rappel après ce nombre de parties clôturées depuis le dernier export */
export const EXPORT_REMINDER_ROUNDS = 5;

export const createBackup = async (): Promise<Backup> => {
  const [stored, rounds, courseSetups, favorites, shots] = await Promise.all([
    db.settings.get("app"),
    db.rounds.toArray(),
    db.courseSetups.toArray(),
    db.favorites.toArray(),
    db.shots.toArray(),
  ]);
  const { id: _id, ...settings } = stored ?? { id: "app", ...DEFAULT_SETTINGS };
  return {
    app: "simgolf",
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: { ...DEFAULT_SETTINGS, ...settings },
    rounds,
    courseSetups,
    favorites,
    shots,
  };
};

export const backupFileName = (date = new Date()): string =>
  `simgolf-sauvegarde-${date.toISOString().slice(0, 10)}.json`;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** Lecture d'un fichier de sauvegarde ; lève une erreur lisible si le format n'est pas reconnu */
export const parseBackup = (text: string): Backup => {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Ce fichier n’est pas un JSON valide.");
  }
  if (!(isObject(data) && data.app === "simgolf" && data.version === 1)) {
    throw new Error("Ce fichier n’est pas une sauvegarde SimGolf.");
  }
  const { rounds, courseSetups, favorites, settings } = data;
  if (!(
    Array.isArray(rounds) &&
    Array.isArray(courseSetups) &&
    Array.isArray(favorites) &&
    isObject(settings)
  )) {
    throw new Error("Sauvegarde incomplète.");
  }
  return data as unknown as Backup;
};

/**
 * Restaure une sauvegarde : les parties, réglages par golf et favoris sont fusionnés (même identifiant : la sauvegarde l'emporte),
 * les réglages de l'app sont remplacés. Une seule partie reste en cours.
 */
export const restoreBackup = async (backup: Backup): Promise<void> => {
  await db.transaction(
    "rw",
    [db.settings, db.rounds, db.courseSetups, db.favorites, db.shots],
    async () => {
      const importedActive = backup.rounds.some((r) => r.status === "active");
      if (importedActive) {
        const active = await db.rounds
          .where("status")
          .equals("active")
          .toArray();
        await db.rounds.bulkPut(
          active.map((r) => ({
            ...r,
            status: "abandoned" as const,
            endedAt: Date.now(),
          }))
        );
      }
      await db.rounds.bulkPut(backup.rounds);
      await db.courseSetups.bulkPut(backup.courseSetups);
      await db.favorites.bulkPut(backup.favorites);
      await db.shots.bulkPut(backup.shots ?? []);
      await db.settings.put({
        id: "app",
        ...DEFAULT_SETTINGS,
        ...backup.settings,
      });
    }
  );
};
