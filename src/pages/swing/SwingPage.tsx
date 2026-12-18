import { Button, Checkbox, Heading, SrOnly, Text } from "@frontguys/ds";
import { useLiveQuery } from "dexie-react-hooks";
import type { ChangeEvent, ReactElement } from "react";
import { useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";

import { Page } from "../../app/Page";
import { RadioList } from "../../components/RadioList/RadioList";
import { Select } from "../../components/Select/Select";
import { db } from "../../db";
import { CLUBS } from "../../features/settings/settings";
import type { ClubId } from "../../features/settings/settings";
import type { SwingView } from "../../features/swing/analysis";
import { createSwing, formatSize } from "../../features/swing/swings";
import { swingMeta, swingTitle } from "./labels";
import { useSwingProgress } from "./useSwingAnalysis";

import styles from "./SwingPage.module.css";

const PERCENT = 100;

const CLUB_OPTIONS = [
  { value: "", label: "Non précisé" },
  ...CLUBS.map((c) => ({ value: c.id, label: c.label })),
];

const STATUS_LABEL = {
  pending: "",
  done: "",
  failed: "Swing non repéré",
} as const;

/** Avancement d'une analyse en cours, visible depuis la liste */
const PendingProgress = ({ id }: { id: string }): ReactElement => {
  const run = useSwingProgress(id);
  let label = "Analyse en attente";
  if (run?.error) {
    label = "Analyse interrompue : ouvre le swing pour la relancer";
  } else if (run?.progress) {
    label = `Analyse en cours : ${Math.round(run.progress * PERCENT)} %`;
  } else if (run) {
    label = "Analyse en cours : chargement du moteur";
  }
  return <p className={styles.meta}>{label}</p>;
};

/** Nouveau swing (F16) : vue, club, capture ou import */
const NewSwing = (): ReactElement => {
  const navigate = useNavigate();
  const headingId = useId();
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<SwingView>("face");
  const [club, setClub] = useState("");
  const [importing, setImporting] = useState(false);

  const onFile = async (
    event: ChangeEvent<HTMLInputElement>
  ): Promise<void> => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) {
      return;
    }
    setImporting(true);
    const id = await createSwing(file, view, (club || null) as ClubId | null);
    navigate(`/swing/${id}`);
  };

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <Heading as="h2" id={headingId} variant="h5">
        Nouveau swing
      </Heading>
      <RadioList
        legend="Angle de vue"
        onChange={setView}
        options={[
          {
            value: "face",
            label: "De face",
            caption:
              "Téléphone face à toi. Mesure la tête, les hanches et les épaules.",
          },
          {
            value: "profil",
            label: "De profil",
            caption:
              "Téléphone derrière toi, dans l’axe de la cible. Mesure la posture et les rotations.",
          },
        ]}
        value={view}
      />
      <Select
        label="Club"
        onChange={(e) => setClub(e.currentTarget.value)}
        options={CLUB_OPTIONS}
        value={club}
      />
      <details className={styles.details}>
        <summary className={styles.summary}>Guide de cadrage</summary>
        <ul className={styles.guide}>
          <li>Pose le téléphone sur un support fixe, à hauteur de hanche.</li>
          <li>Place-toi à environ 3 m.</li>
          <li>
            Ton corps doit être entier dans l’image, de la tête aux pieds.
          </li>
          <li>Filme en pleine lumière, sans contre-jour.</li>
          <li>Ralentis acceptés (120 ou 240 images par seconde).</li>
        </ul>
      </details>
      <div className={styles.actions}>
        <Button disabled={importing} onClick={() => cameraRef.current?.click()}>
          Filmer un swing
        </Button>
        <Button
          disabled={importing}
          onClick={() => galleryRef.current?.click()}
          variant="secondary"
        >
          Importer une vidéo
        </Button>
      </div>
      <p aria-live="polite" className={styles.status}>
        {importing ? "Enregistrement de la vidéo sur ton téléphone…" : ""}
      </p>
      <input
        accept="video/*"
        aria-label="Filmer un swing"
        capture="environment"
        hidden
        onChange={onFile}
        ref={cameraRef}
        tabIndex={-1}
        type="file"
      />
      <input
        aria-label="Importer une vidéo"
        accept="video/*"
        hidden
        onChange={onFile}
        ref={galleryRef}
        tabIndex={-1}
        type="file"
      />
      <Text variant="caption-1">
        La vidéo reste sur ce téléphone. Au-delà de 10 secondes, seules les 10
        secondes autour du swing sont analysées.
      </Text>
    </section>
  );
};

/** Bibliothèque (F18) : liste, place occupée, sélection pour comparer */
const Library = (): ReactElement | null => {
  const navigate = useNavigate();
  const headingId = useId();
  const swings = useLiveQuery(async () => {
    const list = await db.swings.orderBy("createdAt").toArray();
    return list.toReversed();
  }, []);
  const [selected, setSelected] = useState<string[]>([]);
  if (!swings) {
    return null;
  }
  const total = swings.reduce((sum, s) => sum + s.size, 0);
  const comparable = swings.filter((s) => s.status === "done");
  const chosen = selected.filter((id) => comparable.some((s) => s.id === id));

  const toggle = (id: string, checked: boolean): void => {
    setSelected((current) =>
      checked
        ? [...current.filter((x) => x !== id), id].slice(-2)
        : current.filter((x) => x !== id)
    );
  };

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <Heading as="h2" id={headingId} variant="h5">
        Mes swings
      </Heading>
      {swings.length === 0 ? (
        <Text>Aucun swing pour l’instant.</Text>
      ) : (
        <>
          <Text variant="body-2">
            {swings.length} vidéo{swings.length > 1 ? "s" : ""},{" "}
            {formatSize(total)} sur ce téléphone.
          </Text>
          <ul className={styles.list}>
            {swings.map((s) => (
              <li className={styles.item} key={s.id}>
                <div className={styles.main}>
                  <Link className={styles.link} to={`/swing/${s.id}`}>
                    {swingTitle(s)}
                  </Link>
                  <p className={styles.meta}>
                    {[swingMeta(s), formatSize(s.size), STATUS_LABEL[s.status]]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {s.status === "pending" && <PendingProgress id={s.id} />}
                  {s.notes && <p className={styles.meta}>{s.notes}</p>}
                </div>
                {s.status === "done" && (
                  <Checkbox
                    checked={chosen.includes(s.id)}
                    label={
                      <>
                        Comparer
                        <SrOnly> le {swingTitle(s).toLowerCase()}</SrOnly>
                      </>
                    }
                    onChange={(e) => toggle(s.id, e.currentTarget.checked)}
                  />
                )}
              </li>
            ))}
          </ul>
          {comparable.length >= 2 && (
            <div className={styles.actions}>
              <Button
                disabled={chosen.length !== 2}
                onClick={() =>
                  navigate(`/swing/comparer/${chosen[0]}/${chosen[1]}`)
                }
                variant="secondary"
              >
                Comparer les 2 swings cochés
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
};

/** Analyse de swing vidéo (F16, F18) */
export const SwingPage = (): ReactElement => (
  <Page title="Swing">
    <NewSwing />
    <Library />
  </Page>
);
