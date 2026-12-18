import { describe, expect, it } from "vitest";

import {
  analyzeSwing,
  detectView,
  framingIssues,
  LM,
  tipsFor,
} from "./analysis";
import type { Landmark, Metric, PoseFrame, SwingAnalysis } from "./analysis";

const FPS = 30;

const ease = (a: number, b: number, k: number): number =>
  a + ((b - a) * (1 - Math.cos(Math.PI * k))) / 2;

interface Options {
  headShift?: number;
  spineLoss?: boolean;
}

const KEYS = [
  { t: 0, x: 0.5, y: 0.6 },
  { t: 0.5, x: 0.5, y: 0.6 },
  { t: 1.4, x: 0.4, y: 0.15 },
  { t: 1.7, x: 0.5, y: 0.62 },
  { t: 2.3, x: 0.6, y: 0.15 },
  { t: 3, x: 0.6, y: 0.15 },
];

/** Position des mains au temps t, interpolée entre les positions clés */
const handsAt = (t: number): { x: number; y: number } => {
  const k = Math.max(
    0,
    KEYS.findIndex((p, j) => t >= p.t && t <= (KEYS[j + 1]?.t ?? 0))
  );
  const a = KEYS[k] as (typeof KEYS)[number];
  const b = KEYS[k + 1] ?? a;
  const r = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t);
  return { x: ease(a.x, b.x, r), y: ease(a.y, b.y, r) };
};

/** Swing synthétique, golfeur droitier vu de face : montée 0,9 s, descente 0,3 s */
const swing = ({
  headShift = 0,
  spineLoss = false,
}: Options = {}): PoseFrame[] =>
  Array.from({ length: 3 * FPS + 1 }, (_, i) => {
    const t = i / FPS;
    const hands = handsAt(t);
    const progress = Math.min(1, Math.max(0, (t - 0.5) / 1.2));
    const lean = spineLoss ? 0.06 * progress : 0;
    const lm: Landmark[] = Array.from({ length: 33 }, () => ({
      x: 0.5,
      y: 0.5,
      z: 0,
      v: 0.95,
    }));
    const set = (id: number, x: number, y: number): void => {
      lm[id] = { x, y, z: 0, v: 0.95 };
    };
    set(LM.nose, 0.5 + headShift * progress, 0.2);
    set(LM.leftShoulder, 0.55 + lean, 0.3);
    set(LM.rightShoulder, 0.45 + lean, 0.3);
    set(LM.leftHip, 0.53, 0.5);
    set(LM.rightHip, 0.47, 0.5);
    set(LM.leftAnkle, 0.55, 0.9);
    set(LM.rightAnkle, 0.45, 0.9);
    set(LM.leftWrist, hands.x + 0.005, hands.y);
    set(LM.rightWrist, hands.x - 0.005, hands.y);
    return { t, image: lm, world: null };
  });

const analyze = (
  frames: PoseFrame[],
  view: "face" | "profil"
): SwingAnalysis => {
  const result = analyzeSwing(frames, view, "right", 1);
  if (!result) {
    throw new Error("swing non repéré");
  }
  return result;
};

const valueOf = (result: SwingAnalysis, id: Metric["id"]): number =>
  result.metrics.find((m) => m.id === id)?.value ?? Number.NaN;

const metric = (
  id: Metric["id"],
  value: number,
  confidence: Metric["confidence"] = "haute"
): Metric => ({ id, label: id, value, unit: "%", hint: "", confidence });

describe("analyse de swing", () => {
  it("repère les phases", () => {
    const { phases } = analyze(swing(), "face");
    expect(phases.address).toBeGreaterThan(0.45);
    expect(phases.address).toBeLessThan(0.65);
    expect(phases.top).toBeCloseTo(1.4, 1);
    expect(phases.impact).toBeCloseTo(1.7, 1);
    expect(phases.finish).toBeGreaterThan(2.1);
  });

  it("mesure un tempo proche de 3 pour 1", () => {
    const tempo = valueOf(analyze(swing(), "face"), "tempo");
    expect(tempo).toBeGreaterThan(2.6);
    expect(tempo).toBeLessThan(3.4);
  });

  it("conseille de stabiliser la tête quand elle se déplace", () => {
    const result = analyze(swing({ headShift: 0.05 }), "face");
    expect(valueOf(result, "headShift")).toBeGreaterThan(25);
    expect(result.tips.map((t) => t.id)).toContain("tete");
  });

  it("mesure la perte de posture en vue de profil", () => {
    const result = analyze(swing({ spineLoss: true }), "profil");
    expect(Math.abs(valueOf(result, "spineLoss"))).toBeGreaterThan(0);
    expect(result.metrics.some((m) => m.id === "headShift")).toBeFalsy();
  });

  it("ne repère pas de swing sans mouvement", () => {
    const frames = swing();
    const frozen = frames.map((f) => ({
      ...f,
      image: frames[0]?.image ?? null,
    }));
    expect(analyzeSwing(frozen, "face", "right", 1)).toBeNull();
  });
});

describe("conseils", () => {
  it("ignore les mesures de faible confiance", () => {
    expect(tipsFor([metric("headShift", 60, "faible")])).toStrictEqual([]);
  });

  it("classe par impact et limite à 3", () => {
    const tips = tipsFor([
      metric("tempo", 1.8),
      metric("headShift", 40),
      metric("hipSwayTop", -35),
      metric("spineLoss", 12),
    ]);
    expect(tips.map((t) => t.id)).toStrictEqual(["posture", "sway", "tete"]);
  });
});

describe("cadrage", () => {
  it("signale un corps coupé et une image sombre", () => {
    const cut = swing().map((f) => ({
      ...f,
      image:
        f.image?.map((p, i) => (i === LM.leftAnkle ? { ...p, y: 1.02 } : p)) ??
        null,
    }));
    const issues = framingIssues(cut, 0.1);
    expect(issues.some((m) => m.startsWith("Image trop sombre"))).toBeTruthy();
    expect(issues.some((m) => m.startsWith("Corps coupé"))).toBeTruthy();
  });

  it("signale l'absence de corps détecté", () => {
    const frames = swing().map((f) => ({ ...f, image: null }));
    expect(framingIssues(frames, null)[0]).toMatch(/Corps non détecté/u);
  });
});

describe("angle de vue", () => {
  it("reconnaît une vue de face aux épaules larges", () => {
    expect(detectView(swing(), 1)).toBe("face");
  });

  it("reconnaît une vue de profil aux épaules superposées", () => {
    const frames = swing().map((f) => ({
      ...f,
      image:
        f.image?.map((p, i) =>
          i === LM.leftShoulder || i === LM.rightShoulder ? { ...p, x: 0.5 } : p
        ) ?? null,
    }));
    expect(detectView(frames, 1)).toBe("profil");
  });
});

describe("mains masquées", () => {
  it("repère le swing quand le corps masque les mains à l'adresse", () => {
    const frames = swing().map((f) => ({
      ...f,
      image:
        f.image?.map((p, i) =>
          f.t < 0.6 && (i === LM.leftWrist || i === LM.rightWrist)
            ? { ...p, v: 0.02 }
            : p
        ) ?? null,
    }));
    expect(analyzeSwing(frames, "profil", "right", 1)).not.toBeNull();
  });
});
