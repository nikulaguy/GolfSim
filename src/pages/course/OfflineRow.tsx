import { Button, Stack, Text } from "@frontguys/ds";
import type { ReactElement } from "react";
import { useEffect, useState } from "react";

import { useAnnounce } from "../../components/Announcer/Announcer";
import {
  courseTiles,
  isCourseOffline,
  removeOfflineCourse,
  saveCourseOffline,
} from "../../features/courses/repository";
import type { Course } from "../../features/courses/types";
import { AVERAGE_TILE_BYTES } from "../../features/map/tiles";

const formatMegabytes = (bytes: number): string =>
  `${(bytes / 1_000_000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;

/** Enregistrement du golf et de ses photos aériennes pour jouer sans réseau (F04 RG3) */
export const OfflineRow = ({ course }: { course: Course }): ReactElement => {
  const [offline, setOffline] = useState<boolean>();
  const [progress, setProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const announce = useAnnounce();
  const tileCount = courseTiles(course).length;

  useEffect(() => {
    let active = true;
    const check = async (): Promise<void> => {
      const value = await isCourseOffline(course.id);
      if (active) {
        setOffline(value);
      }
    };
    check();
    return () => {
      active = false;
    };
  }, [course.id]);

  const toggle = async (): Promise<void> => {
    let message: string;
    try {
      if (offline) {
        await removeOfflineCourse(course.id);
        message = "Golf retiré de l’appareil.";
      } else {
        setProgress({ done: 0, total: tileCount });
        await saveCourseOffline(course.id, (done, total) =>
          setProgress({ done, total })
        );
        message = "Golf et photos aériennes enregistrés pour jouer hors ligne.";
      }
    } catch {
      message = "Échec du téléchargement : vérifie ta connexion puis réessaie.";
    }
    setProgress(null);
    setOffline(await isCourseOffline(course.id));
    announce(message);
  };

  if (offline === undefined) {
    return <Text variant="body-2">Vérification du hors ligne…</Text>;
  }
  const busy = progress !== null;
  let status = `Non enregistré : enregistre-le avant de partir si le réseau est faible sur le parcours (environ ${formatMegabytes(tileCount * AVERAGE_TILE_BYTES)}, photos aériennes comprises).`;
  if (offline) {
    status =
      "Enregistré sur l’appareil, photos aériennes comprises : la partie fonctionne sans réseau.";
  }
  return (
    <Stack gap={2}>
      <Text variant="body-2">{status}</Text>
      {progress && (
        <label>
          <Text as="span" variant="caption-1">
            Photos aériennes : {progress.done} sur {progress.total}
          </Text>
          <progress max={progress.total} value={progress.done} />
        </label>
      )}
      <Button
        aria-busy={busy}
        disabled={busy}
        onClick={toggle}
        variant="secondary"
      >
        {offline ? "Retirer de l’appareil" : "Enregistrer pour le hors ligne"}
      </Button>
    </Stack>
  );
};
