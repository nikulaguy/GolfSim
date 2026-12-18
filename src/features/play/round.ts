import { db } from "../../db";
import type { HoleScore } from "./scoring";

export type RoundFormat = "stroke" | "stableford";
export type RoundStatus = "active" | "finished" | "abandoned";

export interface Round {
  id: string;
  courseId: string;
  courseName: string;
  layoutLabel: string;
  /** Trous joués, dans l'ordre de jeu */
  holeIds: string[];
  /** Départ choisi (libellé français), null si non renseigné */
  tee: string | null;
  format: RoundFormat;
  /** Index du joueur au moment de la partie */
  index: number | null;
  slope: number | null;
  courseRating: number | null;
  status: RoundStatus;
  startedAt: number;
  endedAt?: number;
  /** Position dans `holeIds` du trou affiché */
  current: number;
  scores: Record<string, HoleScore>;
}

export interface TeeRating {
  slope: number | null;
  /** SSS (Course Rating) pour 18 trous */
  courseRating: number | null;
}

/** Données saisies une fois par golf puis mémorisées (F05) */
export interface CourseSetup {
  courseId: string;
  holes: Record<string, { par?: number; handicap?: number }>;
  /** Clé : `${libellé du parcours}|${départ}` */
  ratings: Record<string, TeeRating>;
}

export interface Favorite {
  courseId: string;
  addedAt: number;
}

export const getActiveRound = (): Promise<Round | undefined> =>
  db.rounds.where("status").equals("active").first();

/** Démarre une partie ; une seule partie en cours (F06 RG1) */
export const startRound = async (
  round: Omit<Round, "id" | "status" | "startedAt" | "scores">
): Promise<Round> => {
  const created: Round = {
    ...round,
    id: crypto.randomUUID(),
    status: "active",
    startedAt: Date.now(),
    scores: {},
  };
  await db.transaction("rw", db.rounds, async () => {
    const active = await db.rounds.where("status").equals("active").toArray();
    await db.rounds.bulkPut(
      active.map((r) => ({
        ...r,
        status: "abandoned" as const,
        endedAt: Date.now(),
      }))
    );
    await db.rounds.add(created);
  });
  return created;
};

export const saveScore = async (
  roundId: string,
  holeId: string,
  score: HoleScore
): Promise<void> => {
  await db.rounds
    .where("id")
    .equals(roundId)
    .modify((round) => {
      round.scores[holeId] = score;
    });
};

export const setCurrentHole = async (
  roundId: string,
  current: number
): Promise<void> => {
  await db.rounds.update(roundId, { current });
};

export const endRound = async (
  roundId: string,
  status: "finished" | "abandoned"
): Promise<void> => {
  await db.rounds.update(roundId, { status, endedAt: Date.now() });
};

export const reopenRound = async (roundId: string): Promise<void> => {
  await db.transaction("rw", db.rounds, async () => {
    const active = await db.rounds.where("status").equals("active").toArray();
    await db.rounds.bulkPut(
      active.map((r) => ({
        ...r,
        status: "abandoned" as const,
        endedAt: Date.now(),
      }))
    );
    await db.rounds.update(roundId, { status: "active", endedAt: undefined });
  });
};

const emptySetup = (courseId: string): CourseSetup => ({
  courseId,
  holes: {},
  ratings: {},
});

export const getCourseSetup = async (courseId: string): Promise<CourseSetup> =>
  (await db.courseSetups.get(courseId)) ?? emptySetup(courseId);

export const saveHoleSetup = async (
  courseId: string,
  holeId: string,
  patch: { par?: number; handicap?: number }
) => {
  const setup = await getCourseSetup(courseId);
  setup.holes[holeId] = { ...setup.holes[holeId], ...patch };
  await db.courseSetups.put(setup);
};

export const saveRating = async (
  courseId: string,
  key: string,
  rating: TeeRating
) => {
  const setup = await getCourseSetup(courseId);
  setup.ratings[key] = rating;
  await db.courseSetups.put(setup);
};

export const toggleFavorite = async (courseId: string): Promise<boolean> => {
  const existing = await db.favorites.get(courseId);
  if (existing) {
    await db.favorites.delete(courseId);
    return false;
  }
  await db.favorites.put({ courseId, addedAt: Date.now() });
  return true;
};
