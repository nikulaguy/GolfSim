import { FormField, Text } from "@frontguys/ds";
import { useLiveQuery } from "dexie-react-hooks";
import type { ReactElement } from "react";

import { SegmentedControl } from "../../components/SegmentedControl/SegmentedControl";
import { Select } from "../../components/Select/Select";
import { db } from "../../db";
import { teeLabel } from "../../features/play/loops";
import { CLUBS } from "../../features/settings/settings";
import type { ClubId, Hand } from "../../features/settings/settings";
import { useSettings } from "../../features/settings/SettingsProvider";
import {
  measuresByClub,
  MIN_SHOTS_FOR_MEDIAN,
} from "../../features/shots/shots";

import styles from "./SettingsPage.module.css";

const HAND_OPTIONS: { value: Hand; label: string }[] = [
  { value: "right", label: "Droitier" },
  { value: "left", label: "Gaucher" },
];

const TEE_OPTIONS = [
  { value: "", label: "Non renseigné" },
  ...["white", "yellow", "blue", "red", "black", "green", "orange"].map(
    (c) => ({
      value: teeLabel(c),
      label: teeLabel(c),
    })
  ),
];

/** Nombre décimal saisi (virgule acceptée), null si vide ou invalide */
const parseDecimal = (value: string): number | null => {
  const text = value.trim();
  const parsed = Number(text.replace(",", "."));
  return text !== "" && Number.isFinite(parsed) ? parsed : null;
};

/** Profil joueur (F03) : index, main, départ habituel, distances par club */
export const ProfileSection = (): ReactElement => {
  const { settings, update } = useSettings();
  const shots = useLiveQuery(() => db.shots.toArray(), [], []);
  const measures = measuresByClub(shots);

  const setClub = (club: ClubId, meters: number | null): void => {
    const others = settings.clubs.filter((c) => c.club !== club);
    update({
      clubs:
        meters === null || meters <= 0 ? others : [...others, { club, meters }],
    });
  };

  return (
    <>
      <FormField
        caption="Ton index WHS, ex. 18,4. Repris à la préparation de chaque partie."
        className={styles.field}
        defaultValue={
          settings.handicapIndex?.toString().replace(".", ",") ?? ""
        }
        inputMode="decimal"
        key={`index-${settings.handicapIndex}`}
        label="Index"
        onBlur={(event) =>
          update({ handicapIndex: parseDecimal(event.currentTarget.value) })
        }
        type="text"
      />
      <SegmentedControl
        legend="Main dominante"
        onChange={(hand) => update({ hand })}
        options={HAND_OPTIONS}
        value={settings.hand}
      />
      <Select
        label="Départ habituel"
        onChange={(event) =>
          update({ usualTee: event.currentTarget.value || null })
        }
        options={TEE_OPTIONS}
        value={settings.usualTee ?? ""}
      />
      <details className={styles.details}>
        <summary className={styles.summary}>Distances par club</summary>
        <Text variant="body-2">
          Distance moyenne en mètres, au vol et roulé. Après{" "}
          {MIN_SHOTS_FOR_MEDIAN} coups mesurés avec un club, la médiane mesurée
          remplace ta saisie. Elles servent au club suggéré en partie.
        </Text>
        <div className={styles.clubs}>
          {CLUBS.map(({ id, label }) => {
            const manual = settings.clubs.find((c) => c.club === id)?.meters;
            const measure = measures.get(id);
            const caption = measure
              ? `${measure.count} coup${measure.count > 1 ? "s" : ""} mesuré${measure.count > 1 ? "s" : ""}, médiane ${Math.round(measure.median ?? 0)} m${measure.count >= MIN_SHOTS_FOR_MEDIAN ? ", utilisée" : ""}.`
              : undefined;
            return (
              <FormField
                caption={caption}
                className={styles.field}
                defaultValue={manual?.toString() ?? ""}
                inputMode="numeric"
                key={`${id}-${manual}`}
                label={label}
                max={400}
                min={0}
                onBlur={(event) =>
                  setClub(id, parseDecimal(event.currentTarget.value))
                }
                type="number"
              />
            );
          })}
        </div>
      </details>
    </>
  );
};
