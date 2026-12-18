import {
  Badge,
  Button,
  Checkbox,
  Heading,
  Text,
  Textarea,
} from "@frontguys/ds";
import { ArrowLeft, ArrowRight } from "@frontguys/ds/icons";
import { useLiveQuery } from "dexie-react-hooks";
import type { ReactElement } from "react";
import { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { Page } from "../../app/Page";
import { useAnnounce } from "../../components/Announcer/Announcer";
import { ConfirmDialog } from "../../components/ConfirmDialog/ConfirmDialog";
import { SwingPlayer } from "../../components/SwingPlayer/SwingPlayer";
import { db } from "../../db";
import { PHASES } from "../../features/swing/analysis";
import type {
  Metric,
  PhaseId,
  SwingAnalysis,
  Tip,
} from "../../features/swing/analysis";
import { deleteSwing, updateSwing } from "../../features/swing/swings";
import type { Swing } from "../../features/swing/swings";
import { NotFoundPage } from "../NotFoundPage";
import { BallEstimates } from "./BallEstimates";
import { swingMeta, swingTitle } from "./labels";
import { retryAnalysis, useSwingProgress } from "./useSwingAnalysis";

import styles from "./SwingDetailPage.module.css";

const FRAME_S = 1 / 30;
const PERCENT = 100;

const number = (n: number): string =>
  n.toLocaleString("fr-FR", { maximumFractionDigits: 1 });

export const formatMetric = (m: Metric): string => {
  if (m.unit === "ratio") {
    return `${number(m.value)} pour 1`;
  }
  const sign = m.unit === "%" && m.value > 0 ? "+" : "";
  return m.unit === "%" ? `${sign}${number(m.value)} %` : `${number(m.value)}°`;
};

/**
 * URL locale de la vidéo, libérée en quittant la page.
 * Liée au swing et non à l'objet Blob : chaque relecture de la base renvoie un nouveau Blob, et changer
 * la source en cours de chargement casse la lecture sur iOS. La vidéo est recopiée en mémoire avec son
 * type explicite : Safari lit mal une vidéo directement issue d'IndexedDB.
 */
export const useVideoUrl = (
  swing: Pick<Swing, "id" | "video">
): string | null => {
  const [url, setUrl] = useState<string | null>(null);
  const { id, video } = swing;
  // Une URL par swing, pas par relecture du Blob
  /* oxlint-disable react/exhaustive-effect-dependencies, react-hooks/exhaustive-deps */
  useEffect(() => {
    let created: string | null = null;
    let cancelled = false;
    const load = async (): Promise<void> => {
      const copy = new Blob([await video.arrayBuffer()], {
        type: video.type || "video/mp4",
      });
      if (!cancelled) {
        created = URL.createObjectURL(copy);
        // #t : iOS affiche alors la première image au lieu d'un cadre noir
        setUrl(`${created}#t=0.001`);
      }
    };
    load();
    return () => {
      cancelled = true;
      if (created) {
        URL.revokeObjectURL(created);
      }
    };
  }, [id]);
  /* oxlint-enable react/exhaustive-effect-dependencies, react-hooks/exhaustive-deps */
  return url;
};

const Metrics = ({ metrics }: { metrics: Metric[] }): ReactElement => {
  const headingId = useId();
  const shown = metrics.filter((m) => m.confidence !== "faible");
  const hidden = metrics.length - shown.length;
  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <Heading as="h2" id={headingId} variant="h5">
        Mesures
      </Heading>
      <dl className={styles.metrics}>
        {shown.map((m) => (
          <div key={m.id}>
            <dt>{m.label}</dt>
            <dd className={styles.value}>{formatMetric(m)}</dd>
            <dd className={styles.hint}>
              {m.hint}{" "}
              <Badge variant={m.confidence === "haute" ? "primary" : "invert"}>
                Confiance {m.confidence}
              </Badge>
            </dd>
          </div>
        ))}
      </dl>
      {hidden > 0 && (
        <Text variant="caption-1">
          {hidden} mesure{hidden > 1 ? "s masquées" : " masquée"} : confiance
          trop faible.
        </Text>
      )}
    </section>
  );
};

const TipCard = ({ tip }: { tip: Tip }): ReactElement => {
  const headingId = useId();
  return (
    <article aria-labelledby={headingId} className={styles.tip}>
      <Heading as="h3" id={headingId} variant="h6">
        {tip.title}
      </Heading>
      <dl className={styles.tipBody}>
        <dt>Observation</dt>
        <dd>{tip.observation}</dd>
        <dt>Cause probable</dt>
        <dd>{tip.cause}</dd>
        <dt>Exercice au practice</dt>
        <dd>{tip.exercise}</dd>
      </dl>
    </article>
  );
};

const Tips = ({ tips }: { tips: Tip[] }): ReactElement => {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <Heading as="h2" id={headingId} variant="h5">
        Conseils
      </Heading>
      {tips.length === 0 ? (
        <Text>Aucun écart repéré sur les mesures fiables.</Text>
      ) : (
        tips.map((tip) => <TipCard key={tip.id} tip={tip} />)
      )}
    </section>
  );
};

interface ViewerProps {
  swing: Swing;
  analysis: SwingAnalysis;
  url: string;
}

/** Lecture image par image, squelette, repères des phases (F17) */
const Viewer = ({ swing, analysis, url }: ViewerProps): ReactElement => {
  const announce = useAnnounce();
  const video = useRef<HTMLVideoElement | null>(null);
  const [skeleton, setSkeleton] = useState(true);

  const step = (delta: number): void => {
    const v = video.current;
    if (v) {
      v.pause();
      v.currentTime = Math.max(0, v.currentTime + delta);
    }
  };

  const goTo = (phase: PhaseId, label: string): void => {
    const v = video.current;
    if (v) {
      v.pause();
      v.currentTime = analysis.phases[phase];
      announce(`${label}, ${number(analysis.phases[phase])} s.`);
    }
  };

  return (
    <div className={styles.viewer}>
      <SwingPlayer
        aspect={swing.aspect}
        frames={swing.frames}
        label={`Vidéo, ${swingMeta(swing).toLowerCase()}`}
        showSkeleton={skeleton}
        src={url}
        trim={swing.trim}
        videoRef={video}
      />
      <Checkbox
        checked={skeleton}
        label="Afficher le squelette"
        onChange={(e) => setSkeleton(e.currentTarget.checked)}
      />
      <div className={styles.row}>
        <Button
          icon={<ArrowLeft />}
          onClick={() => step(-FRAME_S)}
          variant="secondary"
        >
          Image précédente
        </Button>
        <Button
          icon={<ArrowRight />}
          iconPosition="end"
          onClick={() => step(FRAME_S)}
          variant="secondary"
        >
          Image suivante
        </Button>
      </div>
      <fieldset className={styles.phases}>
        <legend className={styles.groupLabel}>Aller à la phase</legend>
        <div className={styles.row}>
          {PHASES.map((p) => (
            <Button
              key={p.id}
              onClick={() => goTo(p.id, p.label)}
              variant="ghost"
            >
              {p.label}
            </Button>
          ))}
        </div>
      </fieldset>
    </div>
  );
};

/** Étape affichée pendant l'analyse : le premier chargement du moteur peut prendre du temps */
const progressLabel = (progress: number | null): string =>
  progress
    ? `Analyse des images sur ton téléphone : ${Math.round(progress * PERCENT)} %`
    : "Chargement du moteur d’analyse (environ 24 Mo la première fois)…";

const Analysis = ({ swing }: { swing: Swing }): ReactElement => {
  const url = useVideoUrl(swing);
  const run = useSwingProgress(swing.id);
  const progressId = useId();
  if (swing.status === "pending") {
    return (
      <div className={styles.section}>
        {run?.error ? (
          <>
            <p className={styles.error} role="alert">
              {run.error}
            </p>
            <div className={styles.row}>
              <Button onClick={() => retryAnalysis(swing.id)}>
                Réessayer l’analyse
              </Button>
            </div>
          </>
        ) : (
          <div className={styles.progress}>
            <p aria-live="polite" id={progressId}>
              {progressLabel(run?.progress ?? 0)}
            </p>
            <progress
              aria-labelledby={progressId}
              max={PERCENT}
              value={
                run?.progress ? Math.round(run.progress * PERCENT) : undefined
              }
            />
          </div>
        )}
      </div>
    );
  }
  return (
    <>
      {swing.framing.length > 0 && (
        <div className={styles.warning}>
          <Heading as="h2" variant="h6">
            Remarques sur la vidéo
          </Heading>
          <ul>
            {swing.framing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}
      {swing.analysis && url ? (
        <>
          <Viewer analysis={swing.analysis} swing={swing} url={url} />
          <Tips tips={swing.analysis.tips} />
          <Metrics metrics={swing.analysis.metrics} />
          <BallEstimates analysis={swing.analysis} swing={swing} />
        </>
      ) : (
        <>
          <Text>
            Swing non repéré : l’app n’a pas trouvé d’adresse immobile suivie
            d’un swing complet. Vérifie le cadrage et filme un nouveau swing, de
            l’adresse au finish.
          </Text>
          <div className={styles.row}>
            <Button
              onClick={() => updateSwing(swing.id, { status: "pending" })}
              variant="secondary"
            >
              Relancer l’analyse
            </Button>
          </div>
        </>
      )}
    </>
  );
};

/** Détail d'un swing : analyse, notes, suppression */
export const SwingDetailPage = (): ReactElement | null => {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const announce = useAnnounce();
  const swing = useLiveQuery(() => db.swings.get(id), [id], null);
  const [confirming, setConfirming] = useState(false);
  if (swing === null) {
    return null;
  }
  if (!swing) {
    return <NotFoundPage />;
  }
  const remove = async (): Promise<void> => {
    setConfirming(false);
    await deleteSwing(swing.id);
    announce("Swing supprimé.");
    navigate("/swing");
  };
  return (
    <Page title={swingTitle(swing)}>
      <Link className={styles.back} to="/swing">
        Mes swings
      </Link>
      <Text>{swingMeta(swing)}</Text>
      <Analysis swing={swing} />
      <Textarea
        defaultValue={swing.notes}
        label="Notes"
        onBlur={(e) => updateSwing(swing.id, { notes: e.currentTarget.value })}
      />
      <div className={styles.row}>
        <Button onClick={() => setConfirming(true)} variant="ghost">
          Supprimer ce swing
        </Button>
      </div>
      <ConfirmDialog
        confirmLabel="Supprimer"
        onCancel={() => setConfirming(false)}
        onConfirm={remove}
        open={confirming}
        title="Supprimer ce swing ?"
      >
        La vidéo et son analyse seront effacées de ce téléphone.
      </ConfirmDialog>
    </Page>
  );
};
