/**
 * Génère les données parcours de l'app.
 *
 *   pnpm data              reconstruit depuis l'instantané OSM existant (data/osm/snapshot.json)
 *   pnpm data --refresh    télécharge un nouvel instantané (Overpass, sinon API OSM)
 *   pnpm data --no-elevation   saute le calcul d'altitude
 *   pnpm data --only=r375467   un seul golf (contrôle)
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { parseArgs } from "node:util";

import type {
  Course,
  CourseIndex,
  CourseSummary,
} from "../../src/features/courses/types.ts";
import { buildCourses } from "./build.ts";
import { addElevation, loadSampler } from "./elevation.ts";
import { fetchFromOsmApi, fetchFromOverpass } from "./osm.ts";
import type { OsmSnapshot } from "./osm.ts";
import { coverageReport } from "./report.ts";

const root = new URL("../../", import.meta.url);
const SNAPSHOT = new URL("data/osm/snapshot.json", root);
const OUT_DIR = new URL("public/courses/", root);
const REPORT = new URL("docs/couverture-osm-idf.md", root);

const { values: args } = parseArgs({
  options: {
    refresh: { type: "boolean", default: false },
    "no-elevation": { type: "boolean", default: false },
    only: { type: "string" },
  },
});

const log = (message: string): void => {
  process.stdout.write(`${message}\n`);
};

const loadSnapshot = async (): Promise<OsmSnapshot> => {
  if (!args.refresh && existsSync(SNAPSHOT)) {
    log("Instantané OSM existant utilisé (--refresh pour le renouveler)");
    return JSON.parse(readFileSync(SNAPSHOT, "utf-8")) as OsmSnapshot;
  }
  let snapshot: OsmSnapshot;
  try {
    log("Téléchargement Overpass…");
    snapshot = await fetchFromOverpass();
  } catch (error) {
    log((error as Error).message);
    log("Repli sur l'API OSM, une requête par golf…");
    snapshot = await fetchFromOsmApi(log);
  }
  mkdirSync(new URL("data/osm/", root), { recursive: true });
  writeFileSync(SNAPSHOT, `${JSON.stringify(snapshot)}\n`);
  log(
    `Instantané : ${snapshot.courses.length} golfs, ${snapshot.features.length} éléments`
  );
  return snapshot;
};

const withElevation = async (course: Course): Promise<Course> => {
  if (args["no-elevation"] || course.status === "missing") {
    return course;
  }
  try {
    const { sample, source } = await loadSampler(course);
    return addElevation(course, sample, source);
  } catch (error) {
    log(
      `  altitude indisponible pour ${course.name} : ${(error as Error).message}`
    );
    return course;
  }
};

const main = async (): Promise<void> => {
  const snapshot = await loadSnapshot();
  let courses = buildCourses(snapshot);
  if (args.only) {
    courses = courses.filter((c) => c.osmId === args.only);
  }

  const done: Course[] = [];
  for (const [i, course] of courses.entries()) {
    log(
      `${i + 1}/${courses.length} ${course.name} (${course.status}, ${course.holes.length} trous)`
    );
    // Séquentiel volontaire : un golf à la fois sur le service de l'IGN
    // oxlint-disable-next-line no-await-in-loop
    done.push(await withElevation(course));
  }

  if (!args.only) {
    rmSync(OUT_DIR, { recursive: true, force: true });
  }
  mkdirSync(OUT_DIR, { recursive: true });
  const summaries: CourseSummary[] = done.map((course) => {
    const json = JSON.stringify(course);
    writeFileSync(new URL(`${course.id}.json`, OUT_DIR), json);
    return {
      id: course.id,
      osmId: course.osmId,
      name: course.name,
      ...(course.city && { city: course.city }),
      center: course.center,
      status: course.status,
      holeCount: course.holes.length,
      holesWithGreen: course.holes.filter((h) => h.greenId).length,
      size: Buffer.byteLength(json),
    };
  });
  if (args.only) {
    log("Mode --only : index et rapport non modifiés");
    return;
  }
  const index: CourseIndex = {
    generatedAt: snapshot.fetchedAt,
    courses: summaries,
  };
  writeFileSync(
    new URL("index.json", OUT_DIR),
    `${JSON.stringify(index, null, 1)}\n`
  );
  writeFileSync(
    REPORT,
    coverageReport(done, snapshot.source, snapshot.fetchedAt)
  );
  const total = summaries.reduce((sum, s) => sum + s.size, 0);
  log(
    `Terminé : ${summaries.length} golfs, ${(total / 1024 / 1024).toFixed(1)} Mo`
  );
};

await main();
