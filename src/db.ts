import { Dexie } from "dexie";
import type { EntityTable } from "dexie";

import type { CourseSetup, Favorite, Round } from "./features/play/round";
import type { Settings } from "./features/settings/settings";
import type { Shot } from "./features/shots/shots";
import type { Swing } from "./features/swing/swings";

interface SettingsRecord extends Settings {
  id: "app";
}

/** Base locale de l'app (IndexedDB). Aucune donnée ne quitte l'appareil. */
export const db = new Dexie("simgolf") as Dexie & {
  settings: EntityTable<SettingsRecord, "id">;
  rounds: EntityTable<Round, "id">;
  courseSetups: EntityTable<CourseSetup, "courseId">;
  favorites: EntityTable<Favorite, "courseId">;
  shots: EntityTable<Shot, "id">;
  swings: EntityTable<Swing, "id">;
};

db.version(1).stores({
  settings: "id",
});

db.version(2).stores({
  settings: "id",
  rounds: "id, status, startedAt",
  courseSetups: "courseId",
  favorites: "courseId",
});

db.version(3).stores({
  settings: "id",
  rounds: "id, status, startedAt",
  courseSetups: "courseId",
  favorites: "courseId",
  shots: "id, roundId, club, at",
});

db.version(4).stores({
  settings: "id",
  rounds: "id, status, startedAt",
  courseSetups: "courseId",
  favorites: "courseId",
  shots: "id, roundId, club, at",
  swings: "id, createdAt",
});
