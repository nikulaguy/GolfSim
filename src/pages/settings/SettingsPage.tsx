import { Checkbox, FormField, Heading, Link, Stack, Text } from "@frontguys/ds";
import type { ReactElement, ReactNode } from "react";
import { useId } from "react";

import { Page } from "../../app/Page";
import { SegmentedControl } from "../../components/SegmentedControl/SegmentedControl";
import {
  clampPlaysLikeFactor,
  PLAYS_LIKE_FACTOR,
} from "../../features/settings/settings";
import type {
  DistanceUnit,
  ThemePreference,
} from "../../features/settings/settings";
import { useSettings } from "../../features/settings/SettingsProvider";
import { PermissionRow } from "./PermissionRow";
import { ProfileSection } from "./ProfileSection";
import { StorageRow } from "./StorageRow";

import styles from "./SettingsPage.module.css";

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "Système" },
  { value: "light", label: "Clair" },
  { value: "dark", label: "Sombre" },
  { value: "sun", label: "Plein soleil" },
];

const UNIT_OPTIONS: { value: DistanceUnit; label: string }[] = [
  { value: "m", label: "Mètres" },
  { value: "yd", label: "Yards" },
];

interface SettingsSectionProps {
  title: string;
  children: ReactNode;
}

const SettingsSection = ({
  title,
  children,
}: SettingsSectionProps): ReactElement => {
  const headingId = useId();
  return (
    <Stack
      aria-labelledby={headingId}
      as="section"
      className={styles.section}
      gap={4}
    >
      <Heading as="h2" id={headingId} variant="h5">
        {title}
      </Heading>
      {children}
    </Stack>
  );
};

/** Réglages (F20) et autorisations (F02) */
export const SettingsPage = (): ReactElement => {
  const { settings, update } = useSettings();

  return (
    <Page title="Réglages">
      <SettingsSection title="Affichage">
        <SegmentedControl
          legend="Thème"
          onChange={(theme) => update({ theme })}
          options={THEME_OPTIONS}
          value={settings.theme}
        />
        <SegmentedControl
          legend="Unité des distances"
          onChange={(unit) => update({ unit })}
          options={UNIT_OPTIONS}
          value={settings.unit}
        />
      </SettingsSection>

      <SettingsSection title="Profil joueur">
        <ProfileSection />
      </SettingsSection>

      <SettingsSection title="En jeu">
        <Checkbox
          caption="Évite la mise en veille pendant une partie. Consomme plus de batterie."
          checked={settings.keepAwake}
          label="Garder l’écran allumé"
          onChange={(event) =>
            update({ keepAwake: event.currentTarget.checked })
          }
        />
        <Checkbox
          caption="Annonce le trou, le par et la distance au centre du green."
          checked={settings.autoAnnounce}
          label="Annonce vocale automatique au changement de trou"
          onChange={(event) =>
            update({ autoAnnounce: event.currentTarget.checked })
          }
        />
        <FormField
          caption={`Mètres ajoutés à la distance pour 1 m de montée, retirés pour 1 m de descente. Entre ${PLAYS_LIKE_FACTOR.min} et ${PLAYS_LIKE_FACTOR.max}, valeur par défaut : 1.`}
          defaultValue={String(settings.playsLikeFactor)}
          className={styles.field}
          inputMode="decimal"
          key={settings.playsLikeFactor}
          label="Coefficient de distance jouée"
          max={PLAYS_LIKE_FACTOR.max}
          min={PLAYS_LIKE_FACTOR.min}
          onBlur={(event) =>
            update({
              playsLikeFactor: clampPlaysLikeFactor(
                event.currentTarget.valueAsNumber
              ),
            })
          }
          step={PLAYS_LIKE_FACTOR.step}
          type="number"
        />
      </SettingsSection>

      <SettingsSection title="Autorisations">
        <Text variant="body-2">
          L’app les demande seulement au moment du besoin. Sans elles, la saisie
          du score et l’import de vidéos restent possibles.
        </Text>
        <PermissionRow
          kind="geolocation"
          label="Position GPS"
          requestLabel="Autoriser la position GPS"
          usage="Distances au green et aux obstacles pendant une partie."
        />
        <PermissionRow
          kind="camera"
          label="Caméra"
          requestLabel="Autoriser la caméra"
          usage="Filmer ton swing au practice."
        />
      </SettingsSection>

      <SettingsSection title="Données">
        <StorageRow />
        <Text variant="body-2">
          Toutes tes données restent sur ce téléphone. Pour les sauvegarder,
          exporte-les depuis l’historique.
        </Text>
      </SettingsSection>

      <SettingsSection title="À propos">
        <Text variant="body-2">Version {__APP_VERSION__}</Text>
        <Text variant="body-2">
          Données des parcours © contributeurs OpenStreetMap, sous licence{" "}
          <Link
            externalLabel="nouvelle fenêtre"
            href="https://opendatacommons.org/licenses/odbl/"
            target="_blank"
          >
            ODbL
          </Link>
          . Altitude et orthophotos © IGN Géoplateforme.
        </Text>
      </SettingsSection>
    </Page>
  );
};
