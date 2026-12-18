import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";

import { db } from "../../db";
import { loadCourse } from "../../features/courses/repository";
import type { Course } from "../../features/courses/types";
import type { Round } from "../../features/play/round";
import type { StatRound } from "../../features/stats/stats";
import { buildRoundView } from "../round/useRound";

/** Golf minimal pour les parties dont le fichier n'est plus disponible (hors ligne, golf retiré) */
const emptyCourse = (round: Round): Course =>
  ({
    id: round.courseId,
    name: round.courseName,
    holes: [],
    greens: [],
    tees: [],
    hazards: [],
    fairways: [],
  }) as unknown as Course;

/** Parties de la plus récente à la plus ancienne, prêtes pour les statistiques (F12) */
export const useHistory = (): StatRound[] | undefined => {
  const data = useLiveQuery(async () => {
    const [rounds, setups] = await Promise.all([
      db.rounds.orderBy("startedAt").toArray(),
      db.courseSetups.toArray(),
    ]);
    return { rounds: rounds.toReversed(), setups };
  }, []);
  const [courses, setCourses] = useState<Map<string, Course>>();

  useEffect(() => {
    if (!data) {
      return;
    }
    let active = true;
    const load = async (): Promise<void> => {
      const ids = [...new Set(data.rounds.map((r) => r.courseId))];
      const entries = await Promise.all(
        ids.map(async (id): Promise<[string, Course | null]> => {
          try {
            return [id, await loadCourse(id)];
          } catch {
            return [id, null];
          }
        })
      );
      if (active) {
        setCourses(
          new Map(entries.flatMap(([id, c]) => (c ? [[id, c] as const] : [])))
        );
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [data]);

  if (!(data && courses)) {
    return undefined;
  }
  const setupById = new Map(data.setups.map((s) => [s.courseId, s]));
  return data.rounds.map((round) => {
    const view = buildRoundView(
      round,
      courses.get(round.courseId) ?? emptyCourse(round),
      setupById.get(round.courseId)
    );
    return {
      id: round.id,
      courseId: round.courseId,
      courseName: round.courseName,
      startedAt: round.startedAt,
      status: round.status,
      slope: round.slope,
      courseRating: round.courseRating,
      holes: view.holes.map((h) => ({
        par: h.par,
        received: h.received,
        score: h.score,
      })),
    };
  });
};
