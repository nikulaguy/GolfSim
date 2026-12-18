import { FormField, Heading, Text } from "@frontguys/ds";
import { useLiveQuery } from "dexie-react-hooks";
import type { ReactElement } from "react";
import { useId, useMemo } from "react";

import { Select } from "../../components/Select/Select";
import { db } from "../../db";
import { unitShort } from "../../features/play/units";
import { CLUBS } from "../../features/settings/settings";
import type { ClubId } from "../../features/settings/settings";
import { useSettings } from "../../features/settings/SettingsProvider";
import type { SwingAnalysis } from "../../features/swing/analysis";
import type { Calibration } from "../../features/swing/ballFlight";
import {
  applyCalibration,
  calibrate,
  estimateBall,
  hasBallModel,
  isReliable,
  MIN_HAND_SPEED,
  peakHandSpeed,
  range,
} from "../../features/swing/ballFlight";
import { updateSwing } from "../../features/swing/swings";
import type { Swing } from "../../features/swing/swings";

import styles from "./SwingDetailPage.module.css";

const MS_TO_KMH = 3.6;
const METERS_PER_YARD = 0.9144;
const PERCENT = 100;

const SLOW_OPTIONS = [
  { value: "1", label: "Temps réel" },
  { value: "4", label: "Ralenti ×4 (120 i/s lu à 30 i/s)" },
  { value: "8", label: "Ralenti ×8 (240 i/s lu à 30 i/s)" },
];

const CLUB_OPTIONS = [
  { value: "", label: "Non précisé" },
  ...CLUBS.map((c) => ({ value: c.id, label: c.label })),
];

const calibrationText = (calibration: Calibration): string => {
  const factor = `coefficient de ${calibration.factor.toLocaleString("fr-FR", { maximumFractionDigits: 2 })}`;
  return calibration.error === null
    ? factor
    : `${factor}, écart moyen de ${Math.round(calibration.error * PERCENT)} %`;
};

const kmh = (ms: number): string => `${Math.round(ms * MS_TO_KMH)} km/h`;

const between = (
  [low, high]: [number, number],
  format: (n: number) => string
): string => `${format(low)} à ${format(high)}`;

/** Estimations de balle (F19) : fourchettes libellées « estimation », calibration, masquage */
export const BallEstimates = ({
  swing,
  analysis,
}: {
  swing: Swing;
  analysis: SwingAnalysis;
}): ReactElement => {
  const { settings } = useSettings();
  const headingId = useId();
  const slowMotion = swing.slowMotion ?? 1;
  const handSpeed = useMemo(
    () => peakHandSpeed(swing.frames, analysis, slowMotion),
    [swing.frames, analysis, slowMotion]
  );
  const points = useLiveQuery(
    async () => {
      const all = await db.swings.toArray();
      return all.flatMap((s) => (s.calibration ? [s.calibration] : []));
    },
    [],
    []
  );
  const calibration = calibrate(points);
  const calibrated = calibration.count > 0;
  const raw =
    handSpeed !== null && hasBallModel(swing.club)
      ? estimateBall(handSpeed, swing.club)
      : null;
  const estimate = raw ? applyCalibration(raw, calibration) : null;
  const { unit } = settings;
  const toDisplay = (m: number): number =>
    unit === "yd" ? m / METERS_PER_YARD : m;
  const distance = (m: number): string =>
    `${Math.round(toDisplay(m))} ${unitShort(unit)}`;

  const saveObserved = (value: string): void => {
    const parsed = Number(value.replace(",", "."));
    const observed =
      Number.isFinite(parsed) && parsed > 0
        ? parsed * (unit === "yd" ? METERS_PER_YARD : 1)
        : null;
    updateSwing(swing.id, {
      calibration: observed && raw ? { estimated: raw.carry, observed } : null,
    });
  };

  const recalibrate = (changes: Partial<Swing>): void => {
    const club = changes.club === undefined ? swing.club : changes.club;
    const speed = peakHandSpeed(
      swing.frames,
      analysis,
      changes.slowMotion ?? slowMotion
    );
    const next =
      speed !== null && hasBallModel(club) ? estimateBall(speed, club) : null;
    updateSwing(swing.id, {
      ...changes,
      calibration:
        swing.calibration && next
          ? { estimated: next.carry, observed: swing.calibration.observed }
          : null,
    });
  };

  const body = (): ReactElement => {
    if (handSpeed !== null && handSpeed < MIN_HAND_SPEED) {
      return (
        <Text>
          Mains trop lentes pour un swing complet ({kmh(handSpeed)}) : pas
          d’estimation. Vérifie la vitesse de la vidéo.
        </Text>
      );
    }
    if (handSpeed === null) {
      return (
        <Text>
          Vitesse des mains non mesurable : poignets peu visibles entre le haut
          du backswing et l’impact.
        </Text>
      );
    }
    if (!(estimate && hasBallModel(swing.club))) {
      return (
        <Text>
          Choisis un club du driver au pitching wedge : il n’y a pas de données
          de référence pour les autres wedges.
        </Text>
      );
    }
    if (!isReliable(calibration)) {
      return (
        <Text>
          Estimations masquées : elles s’écartent trop des distances que tu as
          observées au practice ({calibrationText(calibration)}). Vérifie la
          vitesse de la vidéo, le club et les distances saisies.
        </Text>
      );
    }
    return (
      <dl className={styles.metrics}>
        <div>
          <dt>Vitesse des mains, mesure</dt>
          <dd className={styles.value}>{kmh(estimate.handSpeed)}</dd>
        </div>
        <div>
          <dt>Vitesse de club, estimation</dt>
          <dd className={styles.value}>
            {between(range(estimate.clubSpeed, calibrated), kmh)}
          </dd>
        </div>
        <div>
          <dt>Vitesse de balle, estimation</dt>
          <dd className={styles.value}>
            {between(range(estimate.ballSpeed, calibrated), kmh)}
          </dd>
        </div>
        <div>
          <dt>Carry, estimation</dt>
          <dd className={styles.value}>
            {between(range(estimate.carry, calibrated), distance)}
          </dd>
        </div>
        <div>
          <dt>Distance totale</dt>
          <dd className={styles.hint}>
            Non estimée : pas de donnée de référence fiable pour le roulement.
          </dd>
        </div>
        <div>
          <dt>Angle d’attaque</dt>
          <dd className={styles.hint}>
            Non mesuré : l’app ne suit pas le club.
          </dd>
        </div>
      </dl>
    );
  };

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <Heading as="h2" id={headingId} variant="h5">
        Estimations de balle
      </Heading>
      <Text variant="body-2">
        Calculées à partir de la vitesse de tes mains. Ces chiffres ne
        remplacent pas un radar.
      </Text>
      <Select
        label="Vitesse de la vidéo"
        onChange={(e) =>
          recalibrate({ slowMotion: Number(e.currentTarget.value) })
        }
        options={SLOW_OPTIONS}
        value={String(slowMotion)}
      />
      <Select
        label="Club du swing"
        onChange={(e) =>
          recalibrate({
            club: (e.currentTarget.value || null) as ClubId | null,
          })
        }
        options={CLUB_OPTIONS}
        value={swing.club ?? ""}
      />
      {body()}
      {raw && (
        <FormField
          caption={`Calibration : ${calibration.count} distance${calibration.count > 1 ? "s" : ""} observée${calibration.count > 1 ? "s" : ""} au total. Elle ajuste toutes les estimations.`}
          className={styles.field}
          defaultValue={
            swing.calibration
              ? String(Math.round(toDisplay(swing.calibration.observed)))
              : ""
          }
          inputMode="numeric"
          key={`carry-${swing.calibration?.observed}`}
          label={`Carry observé au practice pour ce swing (${unitShort(unit)})`}
          min={0}
          onBlur={(e) => saveObserved(e.currentTarget.value)}
          type="number"
        />
      )}
    </section>
  );
};
