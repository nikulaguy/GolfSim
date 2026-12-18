import { describe, expect, it } from "vitest";

import { holeAnnouncement } from "./speak";

describe(holeAnnouncement, () => {
  it("formule l'annonce de la spec F15", () => {
    expect(
      holeAnnouncement({
        holeNumber: 7,
        par: 4,
        centerSpoken: "142 mètres",
        delta: 3.2,
      })
    ).toBe("Trou 7, par 4, 142 mètres du centre, 3 mètres de montée");
  });

  it("omet ce qui manque", () => {
    expect(
      holeAnnouncement({
        holeNumber: 2,
        par: null,
        centerSpoken: null,
        delta: -1,
      })
    ).toBe("Trou 2, 1 mètre de descente");
  });
});
