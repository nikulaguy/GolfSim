import { useEffect, useState } from "react";

import { loadCourse, loadCourseIndex } from "./repository";
import type { Course, CourseIndex } from "./types";

export type Loadable<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ok"; data: T };

/** Chargement asynchrone indexé par une clé ; `loader` doit être stable (fonction de module) */
const useLoad = <T>(
  key: string,
  loader: (key: string) => Promise<T>
): Loadable<T> => {
  const [result, setResult] = useState<{ key: string; value: Loadable<T> }>();
  useEffect(() => {
    let active = true;
    const run = async (): Promise<void> => {
      try {
        const data = await loader(key);
        if (active) {
          setResult({ key, value: { status: "ok", data } });
        }
      } catch (error) {
        if (active) {
          setResult({
            key,
            value: {
              status: "error",
              message:
                error instanceof Error ? error.message : "Erreur inconnue",
            },
          });
        }
      }
    };
    run();
    return () => {
      active = false;
    };
  }, [key, loader]);
  return result?.key === key ? result.value : { status: "loading" };
};

const loadIndex = (): Promise<CourseIndex> => loadCourseIndex();
const loadById = (id: string): Promise<Course> =>
  id ? loadCourse(id) : Promise.reject(new Error("Golf inconnu"));

export const useCourseIndex = (): Loadable<CourseIndex> =>
  useLoad("index", loadIndex);

export const useCourse = (id: string | undefined): Loadable<Course> =>
  useLoad(id ?? "", loadById);
