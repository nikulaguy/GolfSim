import { Heading, Text } from "@frontguys/ds";
import type { ReactElement, ReactNode } from "react";
import { useId, useMemo, useState } from "react";
import { Link } from "react-router";

import { Page } from "../app/Page";
import { SegmentedControl } from "../components/SegmentedControl/SegmentedControl";
import { Select } from "../components/Select/Select";
import { TrendChart } from "../components/TrendChart/TrendChart";
import {
  computeStatistics,
  SCORE_CATEGORIES,
  summarizeRound,
} from "../features/stats/stats";
import type { Ratio } from "../features/stats/stats";
import { BackupSection, ExportReminder } from "./history/BackupSection";
import { useHistory } from "./history/useHistory";

import styles from "./HistoryPage.module.css";

type Period = "3" | "12" | "all";
type Depth = "5" | "10" | "20" | "all";

const PERIOD_OPTIONS: { value: Period; label: string }[] = [
  { value: "3", label: "3 mois" },
  { value: "12", label: "12 mois" },
  { value: "all", label: "Tout" },
];

const DEPTH_OPTIONS: { value: Depth; label: string }[] = [
  { value: "5", label: "5" },
  { value: "10", label: "10" },
  { value: "20", label: "20" },
  { value: "all", label: "Toutes" },
];

const STATUS_LABEL = {
  active: "en cours",
  finished: "terminée",
  abandoned: "incomplète",
} as const;
const DAY_MS = 86_400_000;
const MONTH_DAYS = 30.44;

const decimal = (value: number, digits = 1): string =>
  value.toLocaleString("fr-FR", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  });
const percent = ({ hit, total }: Ratio): string =>
  total === 0
    ? "–"
    : `${Math.round((hit / total) * 100)} % (${hit} sur ${total})`;
const shortDate = (timestamp: number): string =>
  new Date(timestamp).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
  });
const longDate = (timestamp: number): string =>
  new Date(timestamp).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}): ReactElement => {
  const id = useId();
  return (
    <section aria-labelledby={id} className={styles.section}>
      <Heading as="h2" id={id} variant="h5">
        {title}
      </Heading>
      {children}
    </section>
  );
};

/** Historique, statistiques et index estimé (F12, F13), sauvegarde (F14) */
export const HistoryPage = (): ReactElement => {
  const history = useHistory();
  const [courseId, setCourseId] = useState("");
  const [period, setPeriod] = useState<Period>("all");
  const [depth, setDepth] = useState<Depth>("20");
  const tableId = useId();
  // Instant de référence des filtres de période, figé à l'ouverture de la page
  // oxlint-disable-next-line react/hook-use-state -- valeur figée volontairement, jamais modifiée
  const [now] = useState(() => Date.now());

  const filtered = useMemo(() => {
    if (!history) {
      return [];
    }
    const since =
      period === "all" ? 0 : now - Number(period) * MONTH_DAYS * DAY_MS;
    return history.filter(
      (r) => (!courseId || r.courseId === courseId) && r.startedAt >= since
    );
  }, [history, courseId, period, now]);

  if (!history) {
    return (
      <Page title="Historique">
        <Text>Chargement…</Text>
      </Page>
    );
  }

  const closed = filtered.filter((r) => r.status !== "active");
  const statRounds = depth === "all" ? closed : closed.slice(0, Number(depth));
  const stats = computeStatistics(statRounds);
  // L'index se calcule sur les 20 dernières parties éligibles, tous golfs et périodes confondus
  const { index } = computeStatistics(
    history.filter((r) => r.status === "finished")
  );
  const summaries = filtered.map(summarizeRound);
  const trend = summaries
    .filter((s) => s.differential !== null)
    .toReversed()
    .map((s) => ({
      label: shortDate(s.startedAt),
      value: s.differential as number,
    }));
  const courseOptions = [
    { value: "", label: "Tous les golfs" },
    ...[
      ...new Map(history.map((r) => [r.courseId, r.courseName])).entries(),
    ].map(([value, label]) => ({ value, label })),
  ];

  return (
    <Page title="Historique">
      <ExportReminder
        closedRounds={history
          .filter((r) => r.status !== "active")
          .map((r) => r.startedAt)}
      />

      <Section title="Index estimé">
        {index ? (
          <Text>
            <strong className={styles.big}>{decimal(index.value)}</strong>{" "}
            {index.counted > 1
              ? `moyenne des ${index.counted} meilleurs différentiels`
              : "meilleur différentiel"}{" "}
            sur tes {index.used} dernières parties éligibles.
          </Text>
        ) : (
          <Text>
            Il faut au moins 3 parties de 18 trous clôturées, avec Slope et SSS,
            pour estimer un index.
          </Text>
        )}
        <Text variant="caption-1">
          Estimation personnelle selon les règles WHS, ce n’est pas ton index
          officiel FFGolf. Les parties de 9 trous ne comptent pas : le WHS ne
          publie pas sa formule de score attendu.
        </Text>
      </Section>

      {history.length === 0 ? (
        <Text>Aucune partie pour le moment.</Text>
      ) : (
        <>
          <Section title="Filtres">
            <Select
              label="Golf"
              onChange={(e) => setCourseId(e.currentTarget.value)}
              options={courseOptions}
              value={courseId}
            />
            <SegmentedControl
              legend="Période"
              onChange={setPeriod}
              options={PERIOD_OPTIONS}
              value={period}
            />
            <SegmentedControl
              legend="Statistiques sur les dernières parties"
              onChange={setDepth}
              options={DEPTH_OPTIONS}
              value={depth}
            />
          </Section>

          <Section title="Statistiques">
            <Text variant="caption-1">
              {statRounds.length} partie{statRounds.length > 1 ? "s" : ""}{" "}
              clôturée{statRounds.length > 1 ? "s" : ""} prise
              {statRounds.length > 1 ? "s" : ""} en compte.
            </Text>
            <dl className={styles.stats}>
              {stats.averageGross.map((g) => (
                <div key={g.holes}>
                  <dt>Score moyen sur {g.holes} trous</dt>
                  <dd>
                    {decimal(g.value)} ({g.rounds} partie
                    {g.rounds > 1 ? "s" : ""})
                  </dd>
                </div>
              ))}
              <div>
                <dt>Putts par trou</dt>
                <dd>
                  {stats.puttsPerHole === null
                    ? "–"
                    : decimal(stats.puttsPerHole, 2)}
                </dd>
              </div>
              <div>
                <dt>Fairways touchés</dt>
                <dd>{percent(stats.fairways)}</dd>
              </div>
              <div>
                <dt>Greens en régulation</dt>
                <dd>{percent(stats.gir)}</dd>
              </div>
              {stats.byPar.map((p) => (
                <div key={p.par}>
                  <dt>Moyenne sur les par {p.par}</dt>
                  <dd>
                    {decimal(p.average, 2)} ({p.holes} trous)
                  </dd>
                </div>
              ))}
            </dl>
            <div className={styles.scroll}>
              <table className={styles.table}>
                <caption>Répartition des scores par trou</caption>
                <thead>
                  <tr>
                    <th scope="col">Résultat</th>
                    <th scope="col">Trous</th>
                  </tr>
                </thead>
                <tbody>
                  {SCORE_CATEGORIES.map((c) => (
                    <tr key={c.key}>
                      <th scope="row">{c.label}</th>
                      <td>{stats.distribution[c.key]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="Parties">
            {trend.length >= 2 ? (
              <TrendChart
                formatValue={(v) => decimal(v)}
                points={trend}
                tableId={tableId}
                title="Tendance du différentiel"
              />
            ) : (
              <Text variant="caption-1">
                La tendance s’affiche à partir de 2 parties avec un
                différentiel.
              </Text>
            )}
            <div className={styles.scroll}>
              <table className={styles.table} id={tableId}>
                <caption>
                  Parties, de la plus récente à la plus ancienne
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Date et golf</th>
                    <th scope="col">Score</th>
                    <th scope="col">Stableford</th>
                    <th scope="col">Différentiel</th>
                  </tr>
                </thead>
                <tbody>
                  {summaries.map((s, i) => {
                    const round = filtered[i];
                    return (
                      <tr key={s.id}>
                        <th className={styles.rowHead} scope="row">
                          <Link
                            className={styles.link}
                            to={
                              round?.status === "active"
                                ? "/partie/carte"
                                : `/historique/${s.id}`
                            }
                          >
                            {longDate(s.startedAt)}
                          </Link>
                          <span>
                            {s.courseName},{" "}
                            {STATUS_LABEL[round?.status ?? "finished"]}
                          </span>
                        </th>
                        <td>
                          {s.strokes}
                          <span className={styles.sub}>
                            {s.played} sur {s.holeCount} trous
                          </span>
                        </td>
                        <td>{s.stableford ?? "–"}</td>
                        <td>
                          {s.differential === null
                            ? "–"
                            : decimal(s.differential)}
                          {s.differentialReason && (
                            <span className={styles.sub}>
                              {s.differentialReason}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Section>
        </>
      )}
      <BackupSection />
    </Page>
  );
};
