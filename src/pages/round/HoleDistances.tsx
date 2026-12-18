import { Button, Heading, Text } from "@frontguys/ds";
import type { ReactElement } from "react";
import { useId, useMemo } from "react";

import { distanceToLine } from "../../features/courses/geo";
import type { Course, Hole } from "../../features/courses/types";
import type { GpsState } from "../../features/gps/useGeolocation";
import type { PermissionStatusValue } from "../../features/permissions/usePermission";
import {
  elevationInfo,
  greenDistances,
  hazardDistances,
} from "../../features/play/distances";
import { formatDelta, formatDistance } from "../../features/play/units";
import { useSettings } from "../../features/settings/SettingsProvider";
import { CaddieTips } from "./CaddieTips";

import styles from "./RoundPage.module.css";

/** F07 RG3 : seuils de précision GPS */
const ACCURACY_WARN_M = 10;
const ACCURACY_BAD_M = 25;
/** F07 RG5 : au-delà, le joueur n'est pas sur le trou */
const OFF_COURSE_M = 1000;

const HAZARD_LABEL = {
  bunker: "Bunker",
  water: "Obstacle d’eau",
  lateral_water: "Obstacle d’eau latéral",
  out_of_bounds: "Hors limites",
} as const;

const COMPASS = [
  "le nord",
  "le nord-est",
  "l’est",
  "le sud-est",
  "le sud",
  "le sud-ouest",
  "l’ouest",
  "le nord-ouest",
];
const compass = (azimuth: number): string =>
  COMPASS[Math.round(azimuth / 45) % 8] ?? "le nord";

interface HoleDistancesProps {
  course: Course;
  hole: Hole;
  gps: GpsState;
  permission: PermissionStatusValue;
  onEnableGps: () => void;
  holeNumber: number;
  par: number | null;
}

const gpsMessage = (
  gps: GpsState,
  permission: PermissionStatusValue
): string => {
  if (gps.status === "waiting") {
    return "Recherche de ta position…";
  }
  if (gps.status === "denied" || permission === "denied") {
    return "Localisation refusée. Réactive-la dans les réglages du téléphone pour voir les distances.";
  }
  if (gps.status === "error") {
    return gps.message;
  }
  if (gps.status === "unsupported") {
    return "Pas de GPS sur cet appareil.";
  }
  return "Active le GPS pour voir les distances au green.";
};

/** Précision du GPS, avec avertissement au-delà des seuils */
const AccuracyNote = ({ accuracy }: { accuracy: number }): ReactElement => {
  const imprecise = accuracy > ACCURACY_BAD_M;
  const warn = accuracy > ACCURACY_WARN_M;
  return (
    <p className={warn ? styles.warning : styles.meta}>
      {imprecise ? "Distances imprécises. " : ""}Précision GPS ±{" "}
      {Math.round(accuracy)} m
      {warn && !imprecise ? ", à prendre avec prudence" : ""}.
    </p>
  );
};

/** Distances en jeu (F07) : centre en très grand, avant, arrière, dénivelé, obstacles */
export const HoleDistances = ({
  course,
  hole,
  gps,
  permission,
  onEnableGps,
  holeNumber,
  par,
}: HoleDistancesProps): ReactElement => {
  const { settings } = useSettings();
  const headingId = useId();
  const hazardsHeadingId = useId();
  const green = course.greens.find((g) => g.id === hole.greenId);
  const hazards = useMemo(
    () => course.hazards.filter((h) => hole.hazardIds.includes(h.id)),
    [course.hazards, hole.hazardIds]
  );
  const { unit } = settings;

  const section = (content: ReactElement): ReactElement => (
    <section aria-labelledby={headingId} className={styles.full}>
      <Heading
        as="h2"
        className={styles.sectionTitle}
        id={headingId}
        variant="h6"
      >
        Distances
      </Heading>
      {content}
    </section>
  );

  if (hole.line.length < 2) {
    return section(
      <Text>
        Trou non cartographié : pas de distances, la saisie du score reste
        disponible.
      </Text>
    );
  }
  if (gps.status !== "ok") {
    const message = gpsMessage(gps, permission);
    return section(
      <div className={styles.stack}>
        <Text>{message}</Text>
        {gps.status === "idle" && permission !== "denied" && (
          <Button onClick={onEnableGps}>Activer le GPS</Button>
        )}
      </div>
    );
  }

  const { position, accuracy } = gps.fix;
  if (distanceToLine(position, hole.line) > OFF_COURSE_M) {
    return section(
      <Text>Tu es à plus de 1 km de ce trou : distances masquées.</Text>
    );
  }
  const imprecise = accuracy > ACCURACY_BAD_M;
  const d = greenDistances(position, hole, green);
  const elevation = elevationInfo(
    position,
    hole,
    green,
    d.center,
    settings.playsLikeFactor
  );
  const ahead = hazardDistances(
    position,
    green?.center ?? (hole.line.at(-1) as [number, number]),
    hazards
  );
  const value = (meters: number | null): string =>
    meters === null ? "non cartographié" : formatDistance(meters, unit);

  return section(
    <div className={styles.stack}>
      <dl
        className={
          imprecise
            ? `${styles.distances} ${styles.imprecise}`
            : styles.distances
        }
      >
        <div className={styles.center}>
          <dt>{green ? "Centre du green" : "Fin du trou"}</dt>
          <dd>{formatDistance(d.center, unit)}</dd>
        </div>
        <div>
          <dt>Avant</dt>
          <dd>{value(d.front)}</dd>
        </div>
        <div>
          <dt>Arrière</dt>
          <dd>{value(d.back)}</dd>
        </div>
        {elevation && (
          <>
            <div>
              <dt>Dénivelé</dt>
              <dd>{formatDelta(elevation.delta)}</dd>
            </div>
            <div>
              <dt>Distance jouée, estimation</dt>
              <dd>{formatDistance(elevation.playsLike, unit)}</dd>
            </div>
          </>
        )}
      </dl>
      <AccuracyNote accuracy={accuracy} />
      <CaddieTips
        center={d.center}
        delta={elevation?.delta ?? null}
        holeId={hole.id}
        holeNumber={holeNumber}
        par={par}
        playsLike={elevation?.playsLike ?? null}
      />
      {green?.slope && (
        <details className={styles.details}>
          <summary className={styles.summary}>Pente du green</summary>
          <p>
            Descend vers {compass(green.slope.downhillAzimuth)},{" "}
            {green.slope.percent.toLocaleString("fr-FR", {
              maximumFractionDigits: 1,
            })}{" "}
            % en moyenne. Calcul d’après le relief IGN, à confirmer sur place.
          </p>
        </details>
      )}
      {ahead.length > 0 && (
        <section aria-labelledby={hazardsHeadingId}>
          <Heading as="h3" id={hazardsHeadingId} variant="h6">
            Obstacles devant
          </Heading>
          <ul className={styles.hazards}>
            {ahead.map((h) => (
              <li key={h.id}>
                <span>{HAZARD_LABEL[h.kind]}</span>
                <span>
                  atteindre {formatDistance(h.reach, unit)}, passer{" "}
                  {formatDistance(h.carry, unit)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
