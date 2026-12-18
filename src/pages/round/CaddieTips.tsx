import { Button, Text } from "@frontguys/ds";
import { useLiveQuery } from "dexie-react-hooks";
import type { ReactElement } from "react";
import { useEffect, useRef } from "react";

import { db } from "../../db";
import { formatDistance, speakDistance } from "../../features/play/units";
import { clubLabel } from "../../features/settings/settings";
import { useSettings } from "../../features/settings/SettingsProvider";
import {
  effectiveDistances,
  measuresByClub,
  suggestClub,
} from "../../features/shots/shots";
import { canSpeak, holeAnnouncement, speak } from "../../features/voice/speak";

import styles from "./RoundPage.module.css";

interface CaddieTipsProps {
  holeId: string;
  holeNumber: number;
  par: number | null;
  /** Distance au centre du green, en mètres */
  center: number;
  /** Distance jouée estimée, en mètres, si le dénivelé est connu */
  playsLike: number | null;
  delta: number | null;
}

/** Club suggéré (F03 RG2) et annonce vocale (F15) */
export const CaddieTips = ({
  holeId,
  holeNumber,
  par,
  center,
  playsLike,
  delta,
}: CaddieTipsProps): ReactElement => {
  const { settings } = useSettings();
  const shots = useLiveQuery(() => db.shots.toArray(), [], []);
  const distances = effectiveDistances(settings.clubs, measuresByClub(shots));
  const goal = playsLike ?? center;
  const suggestion = suggestClub(distances, goal);
  const text = holeAnnouncement({
    holeNumber,
    par,
    centerSpoken: speakDistance(center, settings.unit),
    delta,
  });
  const announced = useRef<string | null>(null);

  // F15 : annonce automatique une fois par trou, à la première position connue (désactivée par défaut, RG1)
  useEffect(() => {
    if (settings.autoAnnounce && announced.current !== holeId) {
      announced.current = holeId;
      speak(text);
    }
  }, [settings.autoAnnounce, holeId, text]);

  return (
    <div className={styles.tips}>
      {suggestion && (
        <Text variant="body-2">
          Club suggéré : <strong>{clubLabel(suggestion.club)}</strong> (
          {formatDistance(suggestion.meters, settings.unit)}, distance{" "}
          {suggestion.source}) pour {formatDistance(goal, settings.unit)}
          {playsLike === null ? "" : " jouées"}.
        </Text>
      )}
      {canSpeak() && (
        <Button onClick={() => speak(text)} variant="secondary">
          Annoncer les distances
        </Button>
      )}
    </div>
  );
};
