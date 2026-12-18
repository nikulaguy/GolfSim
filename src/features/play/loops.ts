import { distance } from "../courses/geo";
import type { Course, Hole, LonLat } from "../courses/types";

export interface Loop {
  /** Nom cartographié ou « Parcours 1 », « Parcours 2 »… */
  name: string;
  holes: Hole[];
}

export interface RoundLayout {
  id: string;
  label: string;
  holes: Hole[];
}

const start = (hole: Hole): LonLat => hole.line[0] as LonLat;
const end = (hole: Hole): LonLat => hole.line.at(-1) as LonLat;
const byRef = (a: Hole, b: Hole): number => (a.ref ?? 99) - (b.ref ?? 99);

/**
 * Reconstitue des boucles quand les numéros de trous se répètent sans nom de boucle :
 * chaque boucle part d'un trou de plus petit numéro, puis enchaîne le trou suivant
 * dont le départ est le plus proche du green précédent.
 */
export const chainHoles = (holes: Hole[]): Hole[][] => {
  const refs = [...new Set(holes.map((h) => h.ref ?? 99))].toSorted(
    (a, b) => a - b
  );
  const remaining = new Set(holes);
  const [firstRef] = refs;
  const chains: Hole[][] = holes
    .filter((h) => (h.ref ?? 99) === firstRef)
    .map((h) => [h]);
  for (const hole of chains.flat()) {
    remaining.delete(hole);
  }
  for (const ref of refs.slice(1)) {
    const candidates = [...remaining].filter((h) => (h.ref ?? 99) === ref);
    const pairs = chains
      .flatMap((chain) =>
        candidates.map((hole) => ({
          chain,
          hole,
          d: distance(end(chain.at(-1) as Hole), start(hole)),
        }))
      )
      .toSorted((a, b) => a.d - b.d);
    const usedChains = new Set<Hole[]>();
    for (const { chain, hole, d } of pairs) {
      const expectedLength = refs.indexOf(ref);
      if (
        usedChains.has(chain) ||
        !remaining.has(hole) ||
        chain.length !== expectedLength
      ) {
        continue;
      }
      // Au-delà de 600 m entre un green et le départ suivant, l'enchaînement est improbable
      if (d > 600) {
        continue;
      }
      chain.push(hole);
      usedChains.add(chain);
      remaining.delete(hole);
    }
  }
  const leftovers = [...remaining].toSorted(byRef);
  return leftovers.length > 0 ? [...chains, leftovers] : chains;
};

/** Boucles d'un golf : nommées dans OSM, sinon reconstituées */
export const detectLoops = (course: Course): Loop[] => {
  const holes = course.holes.filter((h) => h.line.length >= 2);
  if (holes.length === 0) {
    return [];
  }
  if (holes.some((h) => h.loop)) {
    const groups = new Map<string, Hole[]>();
    for (const hole of holes) {
      const name = hole.loop ?? "Autres trous";
      groups.set(name, [...(groups.get(name) ?? []), hole]);
    }
    return [...groups.entries()].map(([name, list]) => ({
      name,
      holes: list.toSorted(byRef),
    }));
  }
  const refs = holes.map((h) => h.ref);
  if (new Set(refs).size === refs.length) {
    return [{ name: "Parcours", holes: holes.toSorted(byRef) }];
  }
  return chainHoles(holes).map((chain, i) => ({
    name: `Parcours ${i + 1}`,
    holes: chain,
  }));
};

const NINE = 9;
const EIGHTEEN = 18;

/** Formules de jeu proposées à partir des boucles : 18 trous, 9 trous, combinaisons de deux 9 */
export const roundLayouts = (loops: Loop[]): RoundLayout[] => {
  const layouts: RoundLayout[] = [];
  const nines = loops.filter((l) => l.holes.length === NINE);
  for (const loop of loops) {
    const count = loop.holes.length;
    if (count >= EIGHTEEN) {
      layouts.push(
        {
          id: `${loop.name}|18`,
          label: `${loop.name}, 18 trous`,
          holes: loop.holes.slice(0, EIGHTEEN),
        },
        {
          id: `${loop.name}|aller`,
          label: `${loop.name}, trous 1 à 9`,
          holes: loop.holes.slice(0, NINE),
        },
        {
          id: `${loop.name}|retour`,
          label: `${loop.name}, trous 10 à 18`,
          holes: loop.holes.slice(NINE, EIGHTEEN),
        }
      );
    } else {
      layouts.push({
        id: `${loop.name}|${count}`,
        label: `${loop.name}, ${count} trous`,
        holes: loop.holes,
      });
    }
  }
  for (const first of nines) {
    for (const second of nines) {
      if (first !== second) {
        layouts.push({
          id: `${first.name}+${second.name}`,
          label: `${first.name} puis ${second.name}, 18 trous`,
          holes: [...first.holes, ...second.holes],
        });
      }
    }
  }
  return layouts;
};

const TEE_COLORS: Record<string, string> = {
  black: "Noir",
  blue: "Bleu",
  green: "Vert",
  orange: "Orange",
  red: "Rouge",
  white: "Blanc",
  yellow: "Jaune",
};

/** Libellé français d'un départ OSM (« yellow » devient « Jaune ») */
export const teeLabel = (label: string): string =>
  label
    .split(";")
    .map((part) => TEE_COLORS[part.trim().toLowerCase()] ?? part.trim())
    .join(" et ");

/** Départs disponibles sur les trous choisis, du plus fréquent au moins fréquent */
export const availableTees = (course: Course, holes: Hole[]): string[] => {
  const ids = new Set(holes.flatMap((h) => h.teeIds));
  const counts = new Map<string, number>();
  for (const tee of course.tees) {
    if (ids.has(tee.id) && tee.label && !tee.label.includes(";")) {
      const label = teeLabel(tee.label);
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .toSorted((a, b) => b[1] - a[1])
    .map(([label]) => label);
};

/** Trou sans géométrie, pour jouer en mode score seul (F04 RG1) */
export const virtualHole = (ref: number): Hole => ({
  id: `trou-${ref}`,
  ref,
  par: null,
  handicap: null,
  line: [],
  length: 0,
  greenId: null,
  teeIds: [],
  hazardIds: [],
});

const virtualLayout = (count: number): RoundLayout => ({
  id: `score-seul|${count}`,
  label: `${count} trous, score seul`,
  holes: Array.from({ length: count }, (_, i) => virtualHole(i + 1)),
});

/** Formules de jeu d'un golf, avec repli en score seul quand aucun trou n'est cartographié */
export const courseLayouts = (course: Course): RoundLayout[] => {
  // Parcours de 18 trous proposés en premier : cas le plus fréquent
  const layouts = roundLayouts(detectLoops(course)).toSorted(
    (a, b) => b.holes.length - a.holes.length
  );
  return layouts.length > 0
    ? layouts
    : [virtualLayout(EIGHTEEN), virtualLayout(NINE)];
};

/** Trou d'une partie, réel ou virtuel */
export const resolveHole = (course: Course, id: string): Hole => {
  const found = course.holes.find((h) => h.id === id);
  if (found) {
    return found;
  }
  return virtualHole(Math.trunc(Number(id.replace("trou-", ""))) || 0);
};
