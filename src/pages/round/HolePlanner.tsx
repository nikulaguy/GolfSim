import { Button, Heading } from "@frontguys/ds";
import type { ReactElement } from "react";
import { useId, useMemo, useState } from "react";

import { HoleMap } from "../../components/HoleMap/HoleMap";
import type { MeasureHandle } from "../../components/HoleMap/HoleMap";
import { SegmentedControl } from "../../components/SegmentedControl/SegmentedControl";
import {
  distance,
  distanceToLine,
  lineLength,
  pointAlong,
  ringCentroid,
} from "../../features/courses/geo";
import type { Course, Hole, LonLat } from "../../features/courses/types";
import { formatDistance } from "../../features/play/units";
import { useSettings } from "../../features/settings/SettingsProvider";

import styles from "./RoundPage.module.css";

/** Éléments dessinés autour du trou */
const DRAW_RANGE_M = 120;
/** Au-delà, le joueur n'est pas sur ce trou : la mesure part du départ */
const PLAYER_RANGE_M = 700;
/** Position proposée pour un point de visée ajouté sans pointer : un drive moyen */
const DEFAULT_AIM_M = 220;

const PLACE_OPTIONS: { value: MeasureHandle; label: string }[] = [
  { value: "aim", label: "Point de visée" },
  { value: "target", label: "Cible" },
];

interface HolePlannerProps {
  course: Course;
  hole: Hole;
  holeNumber: number;
  player?: LonLat;
}

/** Plan du trou : photo aérienne, obstacles, point de visée et cible déplaçables (F07, affichage secondaire) */
export const HolePlanner = ({
  course,
  hole,
  holeNumber,
  player,
}: HolePlannerProps): ReactElement => {
  const { settings } = useSettings();
  const headingId = useId();
  const green = course.greens.find((g) => g.id === hole.greenId);
  const defaultTarget = green?.center ?? (hole.line.at(-1) as LonLat);
  const [aim, setAim] = useState<LonLat | null>(null);
  const [target, setTarget] = useState<LonLat>(defaultTarget);
  const [placeMode, setPlaceMode] = useState<MeasureHandle>("aim");

  const { hazards, fairways } = useMemo(() => {
    const near = (ring: LonLat[]): boolean =>
      distanceToLine(ringCentroid(ring), hole.line) < DRAW_RANGE_M;
    return {
      hazards: course.hazards.filter((h) => near(h.outline)),
      fairways: course.fairways.filter(near),
    };
  }, [course.hazards, course.fairways, hole.line]);
  const tees = useMemo(
    () => course.tees.filter((t) => hole.teeIds.includes(t.id)),
    [course.tees, hole.teeIds]
  );

  const playerOnHole =
    player && distanceToLine(player, hole.line) < PLAYER_RANGE_M;
  const start = playerOnHole && player ? player : (hole.line[0] as LonLat);
  const startLabel = playerOnHole ? "Toi" : "Départ";
  const format = (meters: number): string =>
    formatDistance(meters, settings.unit);

  const addAim = (): void => {
    const length = lineLength(hole.line);
    setAim(pointAlong(hole.line, Math.min(DEFAULT_AIM_M, length / 2)));
  };

  const segments: [string, number][] = aim
    ? [
        [`${startLabel} → visée`, distance(start, aim)],
        ["Visée → cible", distance(aim, target)],
      ]
    : [[`${startLabel} → cible`, distance(start, target)]];

  return (
    <section aria-labelledby={headingId} className={styles.full}>
      <div className={styles.stack}>
        <Heading as="h2" id={headingId} variant="h5">
          Plan du trou {holeNumber}
        </Heading>
        <SegmentedControl
          legend="Un toucher sur la carte place"
          onChange={setPlaceMode}
          options={PLACE_OPTIONS}
          value={placeMode}
        />
        <HoleMap
          aim={aim}
          fairways={fairways}
          formatDistance={format}
          green={green}
          hazards={hazards}
          hole={hole}
          label={`Plan du trou ${holeNumber} sur photo aérienne, départ en bas, green en haut. Mesures détaillées sous la carte.`}
          onAimChange={setAim}
          onTargetChange={setTarget}
          placeMode={placeMode}
          player={playerOnHole ? player : undefined}
          start={start}
          startLabel={startLabel}
          target={target}
          tees={tees}
        />
        <dl className={styles.measures}>
          {segments.map(([term, meters]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{format(meters)}</dd>
            </div>
          ))}
        </dl>
        <div className={styles.holeNav}>
          {aim ? (
            <Button onClick={() => setAim(null)} variant="secondary">
              Retirer le point de visée
            </Button>
          ) : (
            <Button onClick={addAim} variant="secondary">
              Ajouter un point de visée
            </Button>
          )}
          <Button onClick={() => setTarget(defaultTarget)} variant="ghost">
            Cible au centre du green
          </Button>
        </div>
        <ul aria-label="Légende" className={styles.legend}>
          <li>
            <span className={`${styles.swatch} ${styles.swatchBunker}`} />{" "}
            Bunker cartographié
          </li>
          <li>
            <span className={`${styles.swatch} ${styles.swatchWater}`} /> Eau
          </li>
          <li>
            <span className={`${styles.swatch} ${styles.swatchAim}`} /> Point de
            visée
          </li>
          <li>
            <span className={`${styles.swatch} ${styles.swatchTarget}`} /> Cible
          </li>
          {playerOnHole && (
            <li>
              <span className={`${styles.swatch} ${styles.swatchPlayer}`} /> Toi
            </li>
          )}
        </ul>
      </div>
    </section>
  );
};
