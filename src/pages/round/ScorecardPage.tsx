import { Button, Heading, SrOnly, Text } from "@frontguys/ds";
import type { ReactElement } from "react";
import { Fragment, useId, useState } from "react";
import { useNavigate, useParams } from "react-router";

import { Page } from "../../app/Page";
import { RouterLinkButton } from "../../app/RouterLinkButton";
import { ConfirmDialog } from "../../components/ConfirmDialog/ConfirmDialog";
import {
  endRound,
  reopenRound,
  setCurrentHole,
} from "../../features/play/round";
import { stablefordPoints } from "../../features/play/scoring";
import type { RoundHole, RoundView } from "./useRound";
import { useRoundView } from "./useRound";

import styles from "./ScorecardPage.module.css";

const NINE = 9;

const sum = (values: (number | null | undefined)[]): number | null => {
  let total = 0;
  for (const value of values) {
    if (value === null || value === undefined) {
      return null;
    }
    total += value;
  }
  return total;
};

const show = (value: number | null | undefined): string =>
  value === null || value === undefined ? "–" : String(value);

const points = (h: RoundHole): number | null =>
  h.score && h.par !== null && h.received !== null
    ? stablefordPoints(h.par, h.score.strokes, h.received)
    : null;

const formatDate = (timestamp: number): string =>
  new Date(timestamp).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const STATUS_LABEL = {
  active: "En cours",
  finished: "Terminée",
  abandoned: "Incomplète",
} as const;

interface ScorecardProps {
  view: RoundView;
}

const Scorecard = ({ view }: ScorecardProps): ReactElement => {
  const { round, holes, totals, playingHandicap } = view;
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<"close" | "abandon" | null>(null);
  const summaryId = useId();
  const showPoints = holes.some((h) => h.received !== null);
  const active = round.status === "active";
  const missing = holes.filter((h) => !h.score).length;
  const groups =
    holes.length > NINE
      ? [
          { label: "Aller", holes: holes.slice(0, NINE) },
          { label: "Retour", holes: holes.slice(NINE) },
        ]
      : [{ label: null, holes }];

  const subtotal = (list: RoundHole[]) => ({
    par: sum(list.map((h) => h.par)),
    strokes: list.some((h) => h.score)
      ? sum(list.filter((h) => h.score).map((h) => h.score?.strokes))
      : null,
    putts: list.some((h) => h.score)
      ? sum(list.filter((h) => h.score).map((h) => h.score?.putts))
      : null,
    points:
      showPoints && list.some((h) => h.score)
        ? sum(list.filter((h) => h.score).map(points))
        : null,
  });

  const openHole = async (position: number): Promise<void> => {
    await setCurrentHole(round.id, position);
    navigate("/partie");
  };

  const finish = async (status: "finished" | "abandoned"): Promise<void> => {
    setDialog(null);
    await endRound(round.id, status);
    navigate(`/historique/${round.id}`);
  };

  const total = subtotal(holes);
  const rows: [string, string][] = [
    ["Brut", `${totals.strokes} coups sur ${totals.played} trous`],
    [
      "Net",
      totals.net === null
        ? "non calculé (index, Slope, SSS, par ou handicap des trous manquant)"
        : String(totals.net),
    ],
    [
      "Stableford",
      totals.stableford === null
        ? "non calculé"
        : `${totals.stableford} points`,
    ],
    [
      "Handicap de jeu",
      playingHandicap === null ? "non calculé" : String(playingHandicap),
    ],
    ["Putts", show(totals.putts)],
    ["Fairways touchés", `${totals.fairways.hit} sur ${totals.fairways.total}`],
    ["Greens en régulation", `${totals.gir.hit} sur ${totals.gir.total}`],
    ["Pénalités", String(totals.penalties)],
  ];

  return (
    <>
      <Text variant="caption-1">
        {round.courseName}, {round.layoutLabel}
        {round.tee ? `, départ ${round.tee}` : ""}. {STATUS_LABEL[round.status]}
        , {formatDate(round.startedAt)}.
      </Text>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <caption>Score par trou</caption>
          <thead>
            <tr>
              <th scope="col">Trou</th>
              <th scope="col">Par</th>
              <th scope="col">Coups</th>
              <th scope="col">Putts</th>
              {showPoints && <th scope="col">Points</th>}
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => {
              const sub = subtotal(group.holes);
              return (
                <Fragment key={group.label ?? "total"}>
                  {group.holes.map((h) => {
                    const position = holes.indexOf(h);
                    const number = h.hole.ref ?? position + 1;
                    return (
                      <tr key={h.hole.id}>
                        <th scope="row">
                          {active ? (
                            <button
                              className={styles.holeLink}
                              onClick={() => openHole(position)}
                              type="button"
                            >
                              {number}
                              <SrOnly>, ouvrir le trou</SrOnly>
                            </button>
                          ) : (
                            number
                          )}
                        </th>
                        <td>{show(h.par)}</td>
                        <td>{show(h.score?.strokes)}</td>
                        <td>{show(h.score?.putts)}</td>
                        {showPoints && <td>{show(points(h))}</td>}
                      </tr>
                    );
                  })}
                  {group.label && (
                    <tr className={styles.subtotal}>
                      <th scope="row">{group.label}</th>
                      <td>{show(sub.par)}</td>
                      <td>{show(sub.strokes)}</td>
                      <td>{show(sub.putts)}</td>
                      {showPoints && <td>{show(sub.points)}</td>}
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              <td>{show(total.par)}</td>
              <td>{show(total.strokes)}</td>
              <td>{show(total.putts)}</td>
              {showPoints && <td>{show(total.points)}</td>}
            </tr>
          </tfoot>
        </table>
      </div>

      <section aria-labelledby={summaryId} className={styles.full}>
        <Heading as="h2" id={summaryId} variant="h5">
          Résumé
        </Heading>
        <dl className={styles.summary}>
          {rows.map(([term, value]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className={styles.actions}>
        {active ? (
          <>
            <RouterLinkButton to="/partie" variant="secondary">
              Retour au trou
            </RouterLinkButton>
            <Button onClick={() => setDialog("close")}>
              Clôturer la partie
            </Button>
            <Button onClick={() => setDialog("abandon")} variant="ghost">
              Abandonner
            </Button>
          </>
        ) : (
          <Button
            onClick={async () => {
              await reopenRound(round.id);
              navigate("/partie");
            }}
            variant="secondary"
          >
            Rouvrir la partie
          </Button>
        )}
      </div>

      <ConfirmDialog
        confirmLabel="Clôturer"
        onCancel={() => setDialog(null)}
        onConfirm={() => finish("finished")}
        open={dialog === "close"}
        title="Clôturer la partie ?"
      >
        {missing > 0
          ? `${missing} trou${missing > 1 ? "s" : ""} sans score. `
          : ""}
        La carte passe en lecture seule. Tu pourras la rouvrir depuis
        l’historique.
      </ConfirmDialog>
      <ConfirmDialog
        confirmLabel="Abandonner"
        onCancel={() => setDialog(null)}
        onConfirm={() => finish("abandoned")}
        open={dialog === "abandon"}
        title="Abandonner la partie ?"
      >
        Elle reste dans l’historique, marquée incomplète.
      </ConfirmDialog>
    </>
  );
};

/** Carte de score et fin de partie (F11), pour la partie en cours ou une partie passée */
export const ScorecardPage = (): ReactElement => {
  const { id } = useParams();
  const state = useRoundView(id);
  if (state.status === "ok") {
    return (
      <Page title="Carte de score">
        <Scorecard view={state.view} />
      </Page>
    );
  }
  let message = "Chargement…";
  if (state.status === "none") {
    message = "Aucune partie trouvée.";
  } else if (state.status === "error") {
    ({ message } = state);
  }
  return (
    <Page title="Carte de score">
      <Text>{message}</Text>
      {state.status === "none" && (
        <RouterLinkButton to="/">Choisir un golf</RouterLinkButton>
      )}
    </Page>
  );
};
