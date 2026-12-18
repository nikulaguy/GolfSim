import { Button, Checkbox, Heading, Text } from "@frontguys/ds";
import { useLiveQuery } from "dexie-react-hooks";
import type { ReactElement } from "react";
import { useEffect, useId, useRef, useState } from "react";
import { useParams } from "react-router";

import { Page } from "../../app/Page";
import { SwingPlayer } from "../../components/SwingPlayer/SwingPlayer";
import { db } from "../../db";
import { PHASES } from "../../features/swing/analysis";
import type { Phases, SwingAnalysis } from "../../features/swing/analysis";
import type { Swing } from "../../features/swing/swings";
import { NotFoundPage } from "../NotFoundPage";
import { swingMeta, swingTitle } from "./labels";
import { formatMetric, useVideoUrl } from "./SwingDetailPage";

import compare from "./ComparePage.module.css";
import styles from "./SwingDetailPage.module.css";

/** Pas du curseur : 100 crans entre deux phases */
const STEPS = 100;
const LAST = PHASES.length - 1;

/** Temps d'un swing pour une position commune (0 adresse, 1 haut, 2 impact, 3 finish) */
export const timeAt = (phases: Phases, position: number): number => {
  const times = PHASES.map((p) => phases[p.id]);
  const k = Math.min(Math.floor(position), LAST - 1);
  const from = times[k] as number;
  const to = times[k + 1] as number;
  return from + (to - from) * (position - k);
};

const positionText = (position: number): string => {
  const k = Math.round(position);
  if (Math.abs(position - k) < 1 / STEPS) {
    return PHASES[k]?.label ?? "";
  }
  const from = PHASES[Math.floor(position)]?.label ?? "";
  const to = PHASES[Math.floor(position) + 1]?.label ?? "";
  return `Entre ${from.toLowerCase()} et ${to.toLowerCase()}`;
};

interface SideProps {
  swing: Swing;
  position: number;
  skeleton: boolean;
}

const Side = ({
  swing,
  position,
  skeleton,
}: SideProps): ReactElement | null => {
  const url = useVideoUrl(swing.video);
  const video = useRef<HTMLVideoElement | null>(null);
  const analysis = swing.analysis as SwingAnalysis;
  useEffect(() => {
    const v = video.current;
    if (v) {
      v.pause();
      v.currentTime = timeAt(analysis.phases, position);
    }
  }, [analysis, position]);
  if (!url) {
    return null;
  }
  return (
    <figure className={compare.side}>
      <SwingPlayer
        aspect={swing.aspect}
        frames={swing.frames}
        label={`${swingTitle(swing)}, ${swingMeta(swing).toLowerCase()}`}
        showSkeleton={skeleton}
        src={url}
        trim={null}
        videoRef={video}
      />
      <figcaption className={compare.caption}>
        {swingTitle(swing)}
        <br />
        {swingMeta(swing)}
      </figcaption>
    </figure>
  );
};

const MetricsTable = ({ a, b }: { a: Swing; b: Swing }): ReactElement => {
  const ma = (a.analysis as SwingAnalysis).metrics;
  const mb = (b.analysis as SwingAnalysis).metrics;
  const rows = ma.flatMap((m) => {
    const other = mb.find((x) => x.id === m.id);
    return other && m.confidence !== "faible" && other.confidence !== "faible"
      ? [{ m, other }]
      : [];
  });
  return (
    <div className={compare.scroll}>
      <table className={compare.table}>
        <caption>Mesures fiables des deux swings</caption>
        <thead>
          <tr>
            <th scope="col">Mesure</th>
            <th scope="col">{swingTitle(a)}</th>
            <th scope="col">{swingTitle(b)}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ m, other }) => (
            <tr key={m.id}>
              <th scope="row">{m.label}</th>
              <td>{formatMetric(m)}</td>
              <td>{formatMetric(other)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/** Comparaison côte à côte synchronisée sur les phases (F18) */
export const ComparePage = (): ReactElement | null => {
  const { a = "", b = "" } = useParams();
  const swings = useLiveQuery(() => db.swings.bulkGet([a, b]), [a, b], null);
  const [position, setPosition] = useState(0);
  const [skeleton, setSkeleton] = useState(true);
  const sliderId = useId();
  if (swings === null) {
    return null;
  }
  const [sa, sb] = swings;
  if (!(sa?.analysis && sb?.analysis)) {
    return <NotFoundPage />;
  }
  return (
    <Page title="Comparer deux swings">
      <Text variant="body-2">
        Les deux vidéos avancent ensemble, calées sur l’adresse, le haut du
        backswing, l’impact et le finish.
      </Text>
      <div className={compare.sides}>
        <Side position={position} skeleton={skeleton} swing={sa} />
        <Side position={position} skeleton={skeleton} swing={sb} />
      </div>
      <div className={styles.viewer}>
        <label className={compare.slider} htmlFor={sliderId}>
          Position dans le swing
          <input
            aria-valuetext={positionText(position)}
            className={compare.range}
            id={sliderId}
            max={LAST * STEPS}
            min={0}
            onChange={(e) => setPosition(Number(e.currentTarget.value) / STEPS)}
            type="range"
            value={Math.round(position * STEPS)}
          />
        </label>
        <p aria-hidden="true" className={compare.position}>
          {positionText(position)}
        </p>
        <fieldset className={styles.phases}>
          <legend className={styles.groupLabel}>Aller à la phase</legend>
          <div className={styles.row}>
            {PHASES.map((p, i) => (
              <Button key={p.id} onClick={() => setPosition(i)} variant="ghost">
                {p.label}
              </Button>
            ))}
          </div>
        </fieldset>
        <Checkbox
          checked={skeleton}
          label="Afficher les squelettes"
          onChange={(e) => setSkeleton(e.currentTarget.checked)}
        />
      </div>
      <section className={styles.section}>
        <Heading as="h2" variant="h5">
          Mesures
        </Heading>
        <MetricsTable a={sa} b={sb} />
      </section>
    </Page>
  );
};
