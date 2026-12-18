import { Button, Heading, Text } from "@frontguys/ds";
import { useLiveQuery } from "dexie-react-hooks";
import type { ReactElement } from "react";
import { useId, useState } from "react";

import { useAnnounce } from "../../components/Announcer/Announcer";
import { Select } from "../../components/Select/Select";
import { db } from "../../db";
import { distance } from "../../features/courses/geo";
import type { LonLat } from "../../features/courses/types";
import type { GpsState } from "../../features/gps/useGeolocation";
import { formatDistance, speakDistance } from "../../features/play/units";
import { CLUBS, clubLabel } from "../../features/settings/settings";
import type { ClubId } from "../../features/settings/settings";
import { useSettings } from "../../features/settings/SettingsProvider";

import styles from "./RoundPage.module.css";

/** Coup en cours de mesure, conservé si l'app est fermée en marchant vers la balle */
const PENDING_KEY = "simgolf.coup-en-cours";
/** Au-delà, la position est trop imprécise pour une mesure utile */
const MAX_ACCURACY_M = 15;

interface Pending {
  from: LonLat;
  at: number;
  holeId: string;
}

const readPending = (): Pending | null => {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    return raw ? (JSON.parse(raw) as Pending) : null;
  } catch {
    return null;
  }
};

const CLUB_OPTIONS = [
  { value: "", label: "Club non précisé" },
  ...CLUBS.map((c) => ({ value: c.id, label: c.label })),
];

interface ShotTrackerProps {
  roundId: string;
  holeId: string;
  gps: GpsState;
}

/** Mesure de coup (F09) : marquer la position, marcher jusqu'à la balle, enregistrer */
export const ShotTracker = ({
  roundId,
  holeId,
  gps,
}: ShotTrackerProps): ReactElement => {
  const { settings } = useSettings();
  const announce = useAnnounce();
  const headingId = useId();
  const [pending, setPending] = useState<Pending | null>(readPending);
  const [club, setClub] = useState("");
  const shots = useLiveQuery(
    () => db.shots.where("roundId").equals(roundId).toArray(),
    [roundId],
    []
  );
  const holeShots = shots.filter((s) => s.holeId === holeId);
  const fix = gps.status === "ok" ? gps.fix : null;
  const precise = fix !== null && fix.accuracy <= MAX_ACCURACY_M;
  const walked = pending && fix ? distance(pending.from, fix.position) : null;

  const mark = (): void => {
    if (!fix) {
      return;
    }
    const next = { from: fix.position, at: Date.now(), holeId };
    localStorage.setItem(PENDING_KEY, JSON.stringify(next));
    setPending(next);
    announce("Position du coup marquée. Marche jusqu’à ta balle.");
  };

  const cancel = (): void => {
    localStorage.removeItem(PENDING_KEY);
    setPending(null);
    announce("Mesure annulée.");
  };

  const save = async (): Promise<void> => {
    if (!(pending && fix && walked !== null)) {
      return;
    }
    await db.shots.add({
      id: crypto.randomUUID(),
      roundId,
      holeId: pending.holeId,
      club: (club || null) as ClubId | null,
      from: pending.from,
      to: fix.position,
      meters: walked,
      at: Date.now(),
    });
    localStorage.removeItem(PENDING_KEY);
    setPending(null);
    setClub("");
    announce(`Coup enregistré : ${speakDistance(walked, settings.unit)}.`);
  };

  return (
    <section aria-labelledby={headingId} className={styles.full}>
      <div className={styles.stack}>
        <Heading as="h2" id={headingId} variant="h5">
          Mesure de coup
        </Heading>
        {pending ? (
          <>
            <p className={styles.walked}>
              <span>Distance parcourue</span>
              <strong>
                {walked === null
                  ? "position en attente"
                  : formatDistance(walked, settings.unit)}
              </strong>
            </p>
            {fix && !precise && (
              <p className={styles.warning}>
                Précision GPS ± {Math.round(fix.accuracy)} m : mesure
                approximative.
              </p>
            )}
            <Select
              label="Club joué"
              onChange={(e) => setClub(e.currentTarget.value)}
              options={CLUB_OPTIONS}
              value={club}
            />
            <div className={styles.holeNav}>
              <Button disabled={walked === null} onClick={save}>
                Enregistrer à la balle
              </Button>
              <Button onClick={cancel} variant="ghost">
                Annuler la mesure
              </Button>
            </div>
          </>
        ) : (
          <>
            <Text variant="body-2">
              Touche le bouton à l’endroit où tu joues, puis enregistre une fois
              arrivé à ta balle.
            </Text>
            <Button disabled={!fix} onClick={mark} variant="secondary">
              Marquer mon coup
            </Button>
            {!fix && (
              <Text variant="caption-1">
                Active le GPS pour mesurer un coup.
              </Text>
            )}
          </>
        )}
        {holeShots.length > 0 && (
          <ul className={styles.hazards}>
            {holeShots.map((s) => (
              <li key={s.id}>
                <span>{s.club ? clubLabel(s.club) : "Club non précisé"}</span>
                <span>{formatDistance(s.meters, settings.unit)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
