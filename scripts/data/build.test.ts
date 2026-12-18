import { describe, expect, it } from "vitest";

import type { LonLat, Ring } from "../../src/features/courses/types.ts";
import { buildCourses, coverageStatus, slugify } from "./build.ts";
import { joinRings } from "./osm.ts";
import type { OsmFeature, OsmSnapshot } from "./osm.ts";

const M = 1 / 111_195;
const at = (east: number, north: number): LonLat => [
  2.7 + (east * M) / Math.cos((48.8 * Math.PI) / 180),
  48.8 + north * M,
];
const square = (east: number, north: number, size: number): Ring => [
  at(east, north),
  at(east + size, north),
  at(east + size, north + size),
  at(east, north + size),
  at(east, north),
];

const feature = (
  id: string,
  tags: Record<string, string>,
  coords: LonLat[],
  kind: OsmFeature["kind"]
): OsmFeature => ({
  id,
  tags,
  kind,
  coords,
});

const snapshot: OsmSnapshot = {
  fetchedAt: "2026-12-17T10:00:00Z",
  source: "test",
  courses: [
    feature(
      "w1",
      { leisure: "golf_course", name: "Golf d'Essai" },
      square(-100, -100, 1000),
      "area"
    ),
  ],
  features: [
    feature(
      "w10",
      { golf: "hole", ref: "2", par: "4" },
      [at(0, 0), at(0, 300)],
      "line"
    ),
    feature(
      "w11",
      { golf: "hole", ref: "1", par: "3" },
      [at(200, 0), at(200, 150)],
      "line"
    ),
    feature("w20", { golf: "green" }, square(-10, 300, 20), "area"),
    feature("w30", { golf: "tee", tee: "yellow" }, square(-5, -5, 10), "area"),
    feature("n31", { golf: "tee" }, [at(200, -10)], "point"),
    feature("w40", { golf: "bunker" }, square(30, 150, 10), "area"),
    feature("w41", { golf: "bunker" }, square(600, 600, 10), "area"),
    // Hors de tout golf : ignoré
    feature("w50", { golf: "green" }, square(5000, 5000, 20), "area"),
  ],
};

describe("construction des parcours", () => {
  const [course] = buildCourses(snapshot);

  it("rattache greens, départs et obstacles aux trous", () => {
    expect(course?.holes.map((h) => h.ref)).toStrictEqual([1, 2]);
    const hole2 = course?.holes.find((h) => h.ref === 2);
    expect(hole2?.greenId).toBe("w20");
    expect(hole2?.teeIds).toStrictEqual(["w30"]);
    expect(hole2?.hazardIds).toStrictEqual(["w40"]);
    expect(hole2?.length).toBe(300);
  });

  it("gère un trou sans green et les départs ponctuels", () => {
    const hole1 = course?.holes.find((h) => h.ref === 1);
    expect(hole1?.greenId).toBeNull();
    expect(hole1?.teeIds).toStrictEqual(["n31"]);
    expect(course?.greens).toHaveLength(1);
    expect(course?.tees.find((t) => t.id === "w30")?.label).toBe("yellow");
  });

  it("calcule le statut de couverture", () => {
    expect(course?.status).toBe("partial");
    expect(coverageStatus([], 0)).toBe("missing");
    expect(course?.id).toBe("golf-d-essai-w1");
  });
});

describe("outils", () => {
  it("assemble les tronçons d'un multipolygone", () => {
    const [a, b, c, d] = [at(0, 0), at(10, 0), at(10, 10), at(0, 10)];
    const rings = joinRings([
      [a, b],
      [c, b],
      [c, d, a],
    ]);
    expect(rings).toHaveLength(1);
    expect(rings[0]).toHaveLength(5);
  });

  it("produit des identifiants lisibles", () => {
    expect(slugify("Golf de Lésigny-Réveillon")).toBe(
      "golf-de-lesigny-reveillon"
    );
  });
});
