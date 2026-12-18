import { beforeEach, describe, expect, it } from "vitest";

import { db } from "../../db";
import { createBackup, parseBackup, restoreBackup } from "./backup";

describe("sauvegarde", () => {
  beforeEach(async () => {
    await Promise.all([
      db.rounds.clear(),
      db.favorites.clear(),
      db.courseSetups.clear(),
      db.settings.clear(),
    ]);
  });

  it("exporte puis restaure les parties et favoris", async () => {
    await db.favorites.put({ courseId: "bussy", addedAt: 1 });
    const backup = await createBackup();
    await db.favorites.clear();
    await restoreBackup(parseBackup(JSON.stringify(backup)));
    await expect(db.favorites.count()).resolves.toBe(1);
  });

  it("refuse un fichier étranger", () => {
    expect(() => parseBackup('{"foo":1}')).toThrow(
      "Ce fichier n’est pas une sauvegarde SimGolf."
    );
    expect(() => parseBackup("pas du json")).toThrow(
      "Ce fichier n’est pas un JSON valide."
    );
  });
});
