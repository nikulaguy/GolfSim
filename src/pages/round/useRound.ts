import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";

import { db } from "../../db";
import type { Course, Hole } from "../../features/courses/types";
import { useCourse } from "../../features/courses/useCourses";
import type { Loadable } from "../../features/courses/useCourses";
import { resolveHole } from "../../features/play/loops";
import type { CourseSetup, Round } from "../../features/play/round";
import {
  playingHandicap,
  roundTotals,
  strokesReceived,
} from "../../features/play/scoring";
import type { PlayedHole, RoundTotals } from "../../features/play/scoring";

export interface RoundHole extends PlayedHole {
  hole: Hole;
  /** Coups reçus sur ce trou, null si non calculable */
  received: number | null;
}

export interface RoundView {
  round: Round;
  course: Course;
  holes: RoundHole[];
  totals: RoundTotals;
  /** Handicap de jeu, null si index, Slope, SSS ou un par manquent */
  playingHandicap: number | null;
}

/** Assemble partie, golf et réglages saisis en une vue calculée (F10 RG3) */
export const buildRoundView = (
  round: Round,
  course: Course,
  setup: CourseSetup | undefined
): RoundView => {
  const base = round.holeIds.map((id) => {
    const hole = resolveHole(course, id);
    const saved = setup?.holes[id];
    return {
      hole,
      par: hole.par ?? saved?.par ?? null,
      handicap: hole.handicap ?? saved?.handicap ?? null,
      score: round.scores[id],
    };
  });
  const pars = base.map((h) => h.par);
  const parKnown = pars.every((p) => p !== null);
  const { index, slope, courseRating } = round;
  const handicap =
    parKnown && index !== null && slope !== null && courseRating !== null
      ? playingHandicap(
          {
            index,
            slope,
            courseRating,
            par: pars.reduce<number>((sum, p) => sum + (p ?? 0), 0),
          },
          base.length
        )
      : null;
  const received = handicap === null ? null : strokesReceived(base, handicap);
  const holes = base.map((h, i) => ({ ...h, received: received?.[i] ?? null }));
  return {
    round,
    course,
    holes,
    totals: roundTotals(base, received),
    playingHandicap: handicap,
  };
};

export type RoundViewState =
  | { status: "loading" }
  | { status: "none" }
  | { status: "error"; message: string }
  | { status: "ok"; view: RoundView };

/** Partie (en cours ou passée) avec son golf ; "none" si aucune partie */
export const useRoundView = (roundId?: string): RoundViewState => {
  const round = useLiveQuery(
    async () =>
      (roundId
        ? await db.rounds.get(roundId)
        : await db.rounds.where("status").equals("active").first()) ?? null,
    [roundId],
    "loading" as const
  );
  const courseId = round && round !== "loading" ? round.courseId : undefined;
  const course: Loadable<Course> = useCourse(courseId);
  const setup = useLiveQuery(
    () => (courseId ? db.courseSetups.get(courseId) : undefined),
    [courseId]
  );

  return useMemo((): RoundViewState => {
    if (round === "loading") {
      return { status: "loading" };
    }
    if (round === null) {
      return { status: "none" };
    }
    if (course.status !== "ok") {
      return course.status === "error" ? course : { status: "loading" };
    }
    return { status: "ok", view: buildRoundView(round, course.data, setup) };
  }, [round, course, setup]);
};
