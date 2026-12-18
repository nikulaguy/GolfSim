/**
 * Analyse de swing (F17) à partir des points du corps détectés par MediaPipe Pose.
 * Fonctions pures : aucune dépendance au navigateur, testables avec des poses synthétiques.
 * Les seuils sont des valeurs de départ à calibrer sur de vraies vidéos : voir docs/swing-regles.md.
 */

export type SwingView = "face" | "profil";
export type Hand = "right" | "left";

/** Point en coordonnées image normalisées (0 à 1), avec sa visibilité (0 à 1) */
export interface Landmark {
  x: number;
  y: number;
  z: number;
  v: number;
}

export interface PoseFrame {
  /** Temps dans la vidéo, en secondes */
  t: number;
  /** 33 points image, null si aucune personne détectée */
  image: Landmark[] | null;
  /** 33 points en mètres, centrés sur les hanches (z estimé) */
  world: Landmark[] | null;
}

/** Index des points MediaPipe Pose utilisés */
export const LM = {
  nose: 0,
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
} as const;

/** Segments dessinés pour le squelette */
export const SKELETON: [number, number][] = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
];

export type PhaseId = "address" | "top" | "impact" | "finish";

export const PHASES: { id: PhaseId; label: string }[] = [
  { id: "address", label: "Adresse" },
  { id: "top", label: "Haut du backswing" },
  { id: "impact", label: "Impact" },
  { id: "finish", label: "Finish" },
];

export type Phases = Record<PhaseId, number>;

export type Confidence = "haute" | "moyenne" | "faible";

export type MetricId =
  | "tempo"
  | "headShift"
  | "hipSwayTop"
  | "hipShiftImpact"
  | "shoulderTiltAddress"
  | "shoulderTiltImpact"
  | "spineAddress"
  | "spineImpact"
  | "spineLoss"
  | "shoulderTurn"
  | "hipTurn";

export interface Metric {
  id: MetricId;
  label: string;
  value: number;
  unit: "ratio" | "%" | "°";
  /** Repère de lecture, affiché sous la valeur */
  hint: string;
  confidence: Confidence;
}

export interface Tip {
  id: string;
  title: string;
  observation: string;
  cause: string;
  exercise: string;
}

export interface SwingAnalysis {
  /** Temps des phases, en secondes */
  phases: Phases;
  metrics: Metric[];
  tips: Tip[];
}

/** Points indispensables à la détection du cadrage */
const BODY_POINTS = [
  LM.nose,
  LM.leftShoulder,
  LM.rightShoulder,
  LM.leftHip,
  LM.rightHip,
  LM.leftAnkle,
  LM.rightAnkle,
];
const MIN_VISIBILITY = 0.5;
/** Part minimale d'images où une personne est détectée */
const MIN_DETECTION_RATE = 0.6;
/** Hauteur minimale du corps, en part de la hauteur de l'image */
const MIN_BODY_HEIGHT = 0.4;
/** Luminosité moyenne minimale (0 à 1) */
const MIN_BRIGHTNESS = 0.25;
const EDGE = 0.02;

/** Mains immobiles : vitesse sous cette part du pic de vitesse */
const STILL_RATIO = 0.08;
/** Nombre d'images immobiles consécutives pour une adresse ou un finish */
const STILL_FRAMES = 3;
/** Déplacement des mains qui marque le début de la montée, en part de la longueur du buste */
const TAKEAWAY = 0.05;

const DEG = 180 / Math.PI;
const PERCENT = 100;

const CONFIDENCE_HIGH = 0.8;
const CONFIDENCE_MEDIUM = 0.6;

/** Seuils des conseils (docs/swing-regles.md) */
export const THRESHOLDS = {
  tempoFast: 2.5,
  tempoSlow: 4,
  headShift: 25,
  hipSway: 20,
  spineLoss: 8,
} as const;

interface Vec {
  x: number;
  y: number;
}

const midpoint = (a: Landmark, b: Landmark): Landmark => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
  z: (a.z + b.z) / 2,
  v: Math.min(a.v, b.v),
});

/** Coordonnées image corrigées du format (x multiplié par largeur / hauteur) */
const toVec = (p: Landmark, aspect: number): Vec => ({
  x: p.x * aspect,
  y: p.y,
});

const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);

const hands = (lm: Landmark[]): Landmark =>
  midpoint(lm[LM.leftWrist] as Landmark, lm[LM.rightWrist] as Landmark);

const point = (lm: Landmark[], i: number): Landmark => lm[i] as Landmark;

/** Largeur d'épaules / longueur du buste au-dessus de laquelle le golfeur est vu de face */
const FACE_RATIO = 0.4;

/**
 * Angle de vue déduit de la première pose détectée : de face, les épaules sont larges ; de profil (dans l'axe de la cible),
 * elles se superposent. Null si aucune pose.
 */
export const detectView = (
  frames: PoseFrame[],
  aspect: number
): SwingView | null => {
  const lm = frames.find((f) => f.image)?.image;
  if (!lm) {
    return null;
  }
  const shoulders = dist(
    toVec(point(lm, LM.leftShoulder), aspect),
    toVec(point(lm, LM.rightShoulder), aspect)
  );
  const torso = dist(
    toVec(
      midpoint(point(lm, LM.leftShoulder), point(lm, LM.rightShoulder)),
      aspect
    ),
    toVec(midpoint(point(lm, LM.leftHip), point(lm, LM.rightHip)), aspect)
  );
  return torso > 0 && shoulders / torso > FACE_RATIO ? "face" : "profil";
};

/** Problèmes de cadrage détectés (F16), messages prêts à afficher */
export const framingIssues = (
  frames: PoseFrame[],
  brightness: number | null
): string[] => {
  const issues: string[] = [];
  if (brightness !== null && brightness < MIN_BRIGHTNESS) {
    issues.push(
      "Image trop sombre : filme face à la lumière ou dans un endroit plus éclairé."
    );
  }
  const detected = frames.filter((f) => f.image);
  if (
    frames.length === 0 ||
    detected.length / frames.length < MIN_DETECTION_RATE
  ) {
    issues.push(
      "Corps non détecté sur la plupart des images : vérifie que tu es entier dans le cadre et bien éclairé."
    );
    return issues;
  }
  const first = detected[0]?.image as Landmark[];
  const cut = BODY_POINTS.some((i) => {
    const p = point(first, i);
    return (
      p.v < MIN_VISIBILITY ||
      p.x < EDGE ||
      p.x > 1 - EDGE ||
      p.y < EDGE ||
      p.y > 1 - EDGE
    );
  });
  if (cut) {
    issues.push(
      "Corps coupé : recule le téléphone pour te voir de la tête aux pieds."
    );
  }
  const feet = Math.max(
    point(first, LM.leftAnkle).y,
    point(first, LM.rightAnkle).y
  );
  if (!cut && feet - point(first, LM.nose).y < MIN_BODY_HEIGHT) {
    issues.push(
      "Tu es trop loin : ton corps doit occuper au moins la moitié de la hauteur de l’image."
    );
  }
  return issues;
};

interface Track {
  index: number;
  t: number;
  lm: Landmark[];
  /** Mains lissées, pour les vitesses */
  hand: Vec;
  /** Mains brutes, pour les positions extrêmes */
  raw: Vec;
  /** Longueur du buste, unité des seuils de distance */
  torso: number;
}

/** Images exploitables, mains lissées sur 3 images */
const handTrack = (frames: PoseFrame[], aspect: number): Track[] => {
  // Mains gardées même peu visibles : de profil, le corps les masque à l'adresse, mais MediaPipe estime
  // leur position de façon stable. La visibilité ne sert qu'à la confiance des mesures.
  const usable = frames
    .map((f, index) => ({ f, index }))
    .filter(({ f }) => f.image);
  return usable.map(({ f, index }, i) => {
    const near = usable.slice(Math.max(0, i - 1), i + 2);
    const pts = near.map(({ f: g }) =>
      toVec(hands(g.image as Landmark[]), aspect)
    );
    const lm = f.image as Landmark[];
    return {
      index,
      t: f.t,
      lm,
      raw: toVec(hands(lm), aspect),
      torso: dist(
        toVec(
          midpoint(point(lm, LM.leftShoulder), point(lm, LM.rightShoulder)),
          aspect
        ),
        toVec(midpoint(point(lm, LM.leftHip), point(lm, LM.rightHip)), aspect)
      ),
      hand: {
        x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
        y: pts.reduce((s, p) => s + p.y, 0) / pts.length,
      },
    };
  });
};

const speeds = (track: Track[]): number[] =>
  track.map((p, i) => {
    const prev = track[i - 1];
    if (!prev || p.t === prev.t) {
      return 0;
    }
    return dist(p.hand, prev.hand) / (p.t - prev.t);
  });

const isStillRun = (
  v: number[],
  from: number,
  step: 1 | -1,
  limit: number
): boolean => {
  for (let k = 0; k < STILL_FRAMES; k += 1) {
    const s = v[from + k * step];
    if (s === undefined || s >= limit) {
      return false;
    }
  }
  return true;
};

const argBy = (
  track: Track[],
  from: number,
  to: number,
  score: (p: Track) => number
): number => {
  let best = from;
  for (let i = from; i <= to; i += 1) {
    if (score(track[i] as Track) > score(track[best] as Track)) {
      best = i;
    }
  }
  return best;
};

/** Mains sous le milieu du buste : position d'adresse plausible */
const handsLow = (p: Track, aspect: number): boolean => {
  const sh = toVec(
    midpoint(point(p.lm, LM.leftShoulder), point(p.lm, LM.rightShoulder)),
    aspect
  );
  const hip = toVec(
    midpoint(point(p.lm, LM.leftHip), point(p.lm, LM.rightHip)),
    aspect
  );
  return p.hand.y > (sh.y + hip.y) / 2;
};

/**
 * Phases du swing (F17), en index de la piste des mains.
 * Le pic de vitesse des mains repère la descente. L'adresse est la dernière immobilité mains basses avant ce pic ;
 * le haut du backswing est le point le plus haut des mains entre l'adresse et le pic ; le finish est la première
 * immobilité après le pic ; l'impact est le point le plus bas des mains entre le haut et le finish.
 * Les seuils sont relatifs au pic de vitesse : ils restent valables sur un ralenti.
 */
const detectPhases = (
  track: Track[],
  aspect: number
): Record<PhaseId, number> | null => {
  const v = speeds(track);
  const peak = v.indexOf(Math.max(...v));
  if (peak < STILL_FRAMES) {
    return null;
  }
  const limit = (v[peak] as number) * STILL_RATIO;
  let address = -1;
  for (let i = peak - 1; i >= STILL_FRAMES - 1; i -= 1) {
    if (isStillRun(v, i, -1, limit) && handsLow(track[i] as Track, aspect)) {
      address = i;
      break;
    }
  }
  let finish = -1;
  for (let i = peak + 1; i < track.length; i += 1) {
    if (isStillRun(v, i, 1, limit)) {
      finish = i;
      break;
    }
  }
  if (address < 0 || finish < 0) {
    return null;
  }
  // Début de la montée : les mains quittent leur position d'adresse
  const rest = track[address] as Track;
  let start = address;
  while (
    start < peak &&
    dist((track[start + 1] as Track).raw, rest.raw) < rest.torso * TAKEAWAY
  ) {
    start += 1;
  }
  const top = argBy(track, start, peak, (p) => -p.raw.y);
  const impact = argBy(track, top, finish, (p) => p.raw.y);
  if (!(top < impact && impact < finish)) {
    return null;
  }
  return { address: start, top, impact, finish };
};

const confidenceOf = (visibility: number): Confidence => {
  if (visibility >= CONFIDENCE_HIGH) {
    return "haute";
  }
  if (visibility >= CONFIDENCE_MEDIUM) {
    return "moyenne";
  }
  return "faible";
};

const visibilityOf = (frames: Landmark[][], ids: number[]): number => {
  const all = frames.flatMap((lm) => ids.map((i) => point(lm, i).v));
  return Math.min(...all);
};

const round1 = (n: number): number => Math.round(n * 10) / 10;

/** Sens de la cible sur l'image : +1 vers la droite, -1 vers la gauche (vue de face) */
const targetSign = (lm: Landmark[], hand: Hand): number => {
  const lead = hand === "right" ? LM.leftShoulder : LM.rightShoulder;
  const trail = hand === "right" ? LM.rightShoulder : LM.leftShoulder;
  return Math.sign(point(lm, lead).x - point(lm, trail).x) || 1;
};

/** Inclinaison des épaules en degrés, positive si l'épaule arrière est plus basse */
const shoulderTilt = (lm: Landmark[], hand: Hand, aspect: number): number => {
  const lead = toVec(
    point(lm, hand === "right" ? LM.leftShoulder : LM.rightShoulder),
    aspect
  );
  const trail = toVec(
    point(lm, hand === "right" ? LM.rightShoulder : LM.leftShoulder),
    aspect
  );
  return Math.atan2(trail.y - lead.y, Math.abs(lead.x - trail.x)) * DEG;
};

/** Inclinaison de la colonne par rapport à la verticale, en degrés */
const spineAngle = (lm: Landmark[], aspect: number): number => {
  const hip = toVec(
    midpoint(point(lm, LM.leftHip), point(lm, LM.rightHip)),
    aspect
  );
  const sh = toVec(
    midpoint(point(lm, LM.leftShoulder), point(lm, LM.rightShoulder)),
    aspect
  );
  return Math.atan2(Math.abs(sh.x - hip.x), hip.y - sh.y) * DEG;
};

/** Rotation d'un segment gauche-droite dans le plan horizontal (x, z) entre deux poses, en degrés */
const turn = (
  a: Landmark[],
  b: Landmark[],
  left: number,
  right: number
): number => {
  const angle = (lm: Landmark[]): number =>
    Math.atan2(
      point(lm, left).z - point(lm, right).z,
      point(lm, left).x - point(lm, right).x
    );
  let d = Math.abs(angle(b) - angle(a)) * DEG;
  if (d > 180) {
    d = 360 - d;
  }
  return d;
};

const faceMetrics = (
  at: Record<PhaseId, Landmark[]>,
  hand: Hand,
  aspect: number
): Metric[] => {
  const unit = dist(
    toVec(point(at.address, LM.leftShoulder), aspect),
    toVec(point(at.address, LM.rightShoulder), aspect)
  );
  const sign = targetSign(at.address, hand);
  const shift = (from: Landmark, to: Landmark): number =>
    round1((((to.x - from.x) * aspect * sign) / unit) * PERCENT);
  const hip = (lm: Landmark[]): Landmark =>
    midpoint(point(lm, LM.leftHip), point(lm, LM.rightHip));
  const head = [LM.nose];
  const hips = [LM.leftHip, LM.rightHip];
  const shoulders = [LM.leftShoulder, LM.rightShoulder];
  const conf = (frames: Landmark[][], ids: number[]): Confidence =>
    confidenceOf(visibilityOf(frames, [...ids, ...shoulders]));
  return [
    {
      id: "headShift",
      label: "Déplacement latéral de la tête, adresse à impact",
      value: shift(point(at.address, LM.nose), point(at.impact, LM.nose)),
      unit: "%",
      hint: "En part de la largeur des épaules. Positif : vers la cible.",
      confidence: conf([at.address, at.impact], head),
    },
    {
      id: "hipSwayTop",
      label: "Déplacement latéral des hanches au haut du backswing",
      value: shift(hip(at.address), hip(at.top)),
      unit: "%",
      hint: "En part de la largeur des épaules. Négatif : à l’opposé de la cible.",
      confidence: conf([at.address, at.top], hips),
    },
    {
      id: "hipShiftImpact",
      label: "Déplacement latéral des hanches à l’impact",
      value: shift(hip(at.address), hip(at.impact)),
      unit: "%",
      hint: "En part de la largeur des épaules. Positif : vers la cible.",
      confidence: conf([at.address, at.impact], hips),
    },
    {
      id: "shoulderTiltAddress",
      label: "Inclinaison des épaules à l’adresse",
      value: round1(shoulderTilt(at.address, hand, aspect)),
      unit: "°",
      hint: "Positif : épaule arrière plus basse.",
      confidence: conf([at.address], []),
    },
    {
      id: "shoulderTiltImpact",
      label: "Inclinaison des épaules à l’impact",
      value: round1(shoulderTilt(at.impact, hand, aspect)),
      unit: "°",
      hint: "Positif : épaule arrière plus basse.",
      confidence: conf([at.impact], []),
    },
  ];
};

/** Plafond de confiance des rotations : la profondeur (z) est estimée par MediaPipe */
const capMedium = (c: Confidence): Confidence =>
  c === "haute" ? "moyenne" : c;

const profileMetrics = (
  at: Record<PhaseId, Landmark[]>,
  world: Record<PhaseId, Landmark[] | null>,
  aspect: number
): Metric[] => {
  const trunk = [LM.leftShoulder, LM.rightShoulder, LM.leftHip, LM.rightHip];
  const spineAddress = spineAngle(at.address, aspect);
  const spineImpact = spineAngle(at.impact, aspect);
  const metrics: Metric[] = [
    {
      id: "spineAddress",
      label: "Angle de colonne à l’adresse",
      value: round1(spineAddress),
      unit: "°",
      hint: "Inclinaison du buste par rapport à la verticale.",
      confidence: confidenceOf(visibilityOf([at.address], trunk)),
    },
    {
      id: "spineImpact",
      label: "Angle de colonne à l’impact",
      value: round1(spineImpact),
      unit: "°",
      hint: "Inclinaison du buste par rapport à la verticale.",
      confidence: confidenceOf(visibilityOf([at.impact], trunk)),
    },
    {
      id: "spineLoss",
      label: "Maintien de la posture",
      value: round1(spineAddress - spineImpact),
      unit: "°",
      hint: "Redressement du buste entre l’adresse et l’impact. Proche de 0 : posture maintenue.",
      confidence: confidenceOf(visibilityOf([at.address, at.impact], trunk)),
    },
  ];
  if (world.address && world.top) {
    const vis = visibilityOf([world.address, world.top], trunk);
    metrics.push(
      {
        id: "shoulderTurn",
        label: "Rotation des épaules au haut du backswing, estimation",
        value: Math.round(
          turn(world.address, world.top, LM.leftShoulder, LM.rightShoulder)
        ),
        unit: "°",
        hint: "Par rapport à l’adresse. Profondeur estimée par l’IA : ordre de grandeur.",
        confidence: capMedium(confidenceOf(vis)),
      },
      {
        id: "hipTurn",
        label: "Rotation des hanches au haut du backswing, estimation",
        value: Math.round(
          turn(world.address, world.top, LM.leftHip, LM.rightHip)
        ),
        unit: "°",
        hint: "Par rapport à l’adresse. Profondeur estimée par l’IA : ordre de grandeur.",
        confidence: capMedium(confidenceOf(vis)),
      }
    );
  }
  return metrics;
};

const format = (n: number): string =>
  Math.abs(n).toLocaleString("fr-FR", { maximumFractionDigits: 1 });

/** Règles des conseils (RG1), dans l'ordre d'impact sur le coup */
const RULES: {
  metric: MetricId;
  applies: (v: number) => boolean;
  tip: (v: number) => Tip;
}[] = [
  {
    metric: "spineLoss",
    applies: (v) => v > THRESHOLDS.spineLoss,
    tip: (v) => ({
      id: "posture",
      title: "Garde ta posture jusqu’à l’impact",
      observation: `Ton buste se redresse de ${format(v)}° entre l’adresse et l’impact.`,
      cause:
        "Les hanches avancent vers la balle pendant la descente, ce qui relève le buste.",
      exercise:
        "Place une chaise derrière toi, fesses en contact à l’adresse. Fais 10 swings lents sans balle en gardant le contact jusqu’à l’impact, puis 10 balles au fer 7.",
    }),
  },
  {
    metric: "hipSwayTop",
    applies: (v) => v < -THRESHOLDS.hipSway,
    tip: (v) => ({
      id: "sway",
      title: "Tourne les hanches au lieu de les glisser",
      observation: `Au haut du backswing, tes hanches se sont décalées de ${format(v)} % de la largeur des épaules, à l’opposé de la cible.`,
      cause:
        "Les hanches glissent latéralement à la montée au lieu de tourner.",
      exercise:
        "Plante un bâton d’alignement à la verticale contre l’extérieur de ta hanche arrière. Monte sans le toucher : 10 swings à mi-vitesse, puis 10 balles.",
    }),
  },
  {
    metric: "headShift",
    applies: (v) => Math.abs(v) > THRESHOLDS.headShift,
    tip: (v) => ({
      id: "tete",
      title: "Stabilise ta tête",
      observation: `Ta tête se déplace de ${format(v)} % de la largeur des épaules entre l’adresse et l’impact, ${v > 0 ? "vers" : "à l’opposé de"} la cible.`,
      cause:
        "Le haut du corps suit un mouvement latéral au lieu de tourner autour de la colonne.",
      exercise:
        "Au practice, aligne ta tête sur un repère fixe devant toi (un poteau, l’ombre d’un bâton). Garde-la sur ce repère jusqu’après l’impact : 10 balles au fer 7.",
    }),
  },
  {
    metric: "tempo",
    applies: (v) => v < THRESHOLDS.tempoFast,
    tip: (v) => ({
      id: "tempo-rapide",
      title: "Prends le temps de monter",
      observation: `Ton tempo est de ${format(v)} pour 1 : la montée est rapide par rapport à la descente. La référence courante est autour de 3 pour 1.`,
      cause: "Montée précipitée, souvent pour chercher de la puissance.",
      exercise:
        "Compte « un, deux, trois » pendant la montée et « quatre » à l’impact. 10 balles au fer 7 à 70 % de ta vitesse.",
    }),
  },
  {
    metric: "tempo",
    applies: (v) => v > THRESHOLDS.tempoSlow,
    tip: (v) => ({
      id: "tempo-lent",
      title: "Enchaîne la montée et la descente",
      observation: `Ton tempo est de ${format(v)} pour 1 : la montée est lente par rapport à la descente. La référence courante est autour de 3 pour 1.`,
      cause: "Montée très lente ou pause marquée en haut du backswing.",
      exercise:
        "Fais 10 swings sans pause en haut, en comptant « un, deux, trois » à la montée et « quatre » à l’impact, puis 10 balles au même rythme.",
    }),
  },
];

const MAX_TIPS = 3;

/** Conseils (1 à 3) issus des mesures fiables uniquement (RG1, RG2) */
export const tipsFor = (metrics: Metric[]): Tip[] =>
  RULES.flatMap((rule) => {
    const m = metrics.find((x) => x.id === rule.metric);
    return m && m.confidence !== "faible" && rule.applies(m.value)
      ? [rule.tip(m.value)]
      : [];
  }).slice(0, MAX_TIPS);

/**
 * Analyse complète (F17). Retourne null si le swing n'est pas repéré.
 * aspect : largeur / hauteur de la vidéo.
 */
export const analyzeSwing = (
  frames: PoseFrame[],
  view: SwingView,
  hand: Hand,
  aspect: number
): SwingAnalysis | null => {
  const track = handTrack(frames, aspect);
  const idx = detectPhases(track, aspect);
  if (!idx) {
    return null;
  }
  const pick = <T>(f: (p: Track) => T): Record<PhaseId, T> => ({
    address: f(track[idx.address] as Track),
    top: f(track[idx.top] as Track),
    impact: f(track[idx.impact] as Track),
    finish: f(track[idx.finish] as Track),
  });
  const phases = pick((p) => p.t);
  const at = pick((p) => p.lm);
  const world = pick((p) => frames[p.index]?.world ?? null);
  const tempo: Metric = {
    id: "tempo",
    label: "Tempo, montée sur descente",
    value: round1((phases.top - phases.address) / (phases.impact - phases.top)),
    unit: "ratio",
    hint: "Référence courante autour de 3 pour 1.",
    // L'adresse est repérée par l'immobilité, fiable même mains masquées : seuls le haut et l'impact comptent
    confidence: confidenceOf(
      visibilityOf([at.top, at.impact], [LM.leftWrist, LM.rightWrist])
    ),
  };
  const metrics = [
    tempo,
    ...(view === "face"
      ? faceMetrics(at, hand, aspect)
      : profileMetrics(at, world, aspect)),
  ];
  return { phases, metrics, tips: tipsFor(metrics) };
};
