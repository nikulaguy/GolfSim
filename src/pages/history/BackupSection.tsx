import { Button, Heading, Text } from "@frontguys/ds";
import type { ChangeEvent, ReactElement } from "react";
import { useId, useRef, useState } from "react";

import { useAnnounce } from "../../components/Announcer/Announcer";
import { ConfirmDialog } from "../../components/ConfirmDialog/ConfirmDialog";
import { StatusBanner } from "../../components/StatusBanner/StatusBanner";
import {
  backupFileName,
  createBackup,
  EXPORT_REMINDER_ROUNDS,
  parseBackup,
  restoreBackup,
} from "../../features/backup/backup";
import type { Backup } from "../../features/backup/backup";
import { useSettings } from "../../features/settings/SettingsProvider";

import styles from "../HistoryPage.module.css";

const longDate = (timestamp: number): string =>
  new Date(timestamp).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const plural = (count: number, word: string): string =>
  `${count} ${word}${count > 1 ? "s" : ""}`;

/** Télécharge la sauvegarde et note la date de l'export */
const useExport = (): (() => Promise<void>) => {
  const { update } = useSettings();
  const announce = useAnnounce();
  return async () => {
    const backup = await createBackup();
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = backupFileName();
    link.click();
    URL.revokeObjectURL(url);
    update({ lastExportAt: Date.now() });
    announce("Sauvegarde téléchargée.");
  };
};

interface ExportReminderProps {
  /** Dates de début des parties clôturées */
  closedRounds: number[];
}

/** F14 RG1 : rappel d'export après 5 parties clôturées non sauvegardées */
export const ExportReminder = ({
  closedRounds,
}: ExportReminderProps): ReactElement | null => {
  const { settings } = useSettings();
  const exportData = useExport();
  const unsaved = closedRounds.filter(
    (t) => settings.lastExportAt === null || t > settings.lastExportAt
  ).length;
  if (unsaved < EXPORT_REMINDER_ROUNDS) {
    return null;
  }
  return (
    <StatusBanner
      actions={<Button onClick={exportData}>Exporter maintenant</Button>}
      className={styles.section}
      message={`${unsaved} parties ne sont pas sauvegardées. Les données d’un navigateur peuvent être effacées.`}
      tone="warning"
    />
  );
};

/** Sauvegarde : export JSON, import avec aperçu et confirmation (F14) */
export const BackupSection = (): ReactElement => {
  const { settings } = useSettings();
  const announce = useAnnounce();
  const exportData = useExport();
  const headingId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Backup | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (
    event: ChangeEvent<HTMLInputElement>
  ): Promise<void> => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) {
      return;
    }
    try {
      setError(null);
      setPending(parseBackup(await file.text()));
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : "Fichier illisible.");
    }
  };

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <Heading as="h2" id={headingId} variant="h5">
        Sauvegarde
      </Heading>
      <Text variant="body-2">
        Tes parties, réglages par golf et favoris dans un fichier, sans les
        vidéos.
        {settings.lastExportAt
          ? ` Dernier export le ${longDate(settings.lastExportAt)}.`
          : " Aucun export pour l’instant."}
      </Text>
      <div className={styles.actions}>
        <Button onClick={exportData} variant="secondary">
          Exporter mes données
        </Button>
        <Button onClick={() => fileRef.current?.click()} variant="ghost">
          Importer une sauvegarde
        </Button>
        <input
          accept="application/json,.json"
          className={styles.hiddenInput}
          onChange={onFile}
          ref={fileRef}
          tabIndex={-1}
          type="file"
        />
      </div>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <ConfirmDialog
        confirmLabel="Importer"
        onCancel={() => setPending(null)}
        onConfirm={async () => {
          if (pending) {
            await restoreBackup(pending);
            setPending(null);
            announce("Sauvegarde importée.");
          }
        }}
        open={pending !== null}
        title="Importer cette sauvegarde ?"
      >
        {pending &&
          `Export du ${longDate(Date.parse(pending.exportedAt))} : ${plural(pending.rounds.length, "partie")}, ${plural(pending.favorites.length, "favori")}. Les parties sont ajoutées ou mises à jour, aucune n’est supprimée. Tes réglages sont remplacés par ceux du fichier.`}
      </ConfirmDialog>
    </section>
  );
};
