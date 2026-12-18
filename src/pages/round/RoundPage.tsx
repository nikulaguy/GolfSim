import { Button, Text } from "@frontguys/ds";
import { ArrowLeft, ArrowRight } from "@frontguys/ds/icons";
import type { ReactElement } from "react";
import { useMemo, useRef, useState } from "react";

import { Page } from "../../app/Page";
import { RouterLinkButton } from "../../app/RouterLinkButton";
import { useAnnounce } from "../../components/Announcer/Announcer";
import { StatusBanner } from "../../components/StatusBanner/StatusBanner";
import { distance } from "../../features/courses/geo";
import type { LonLat } from "../../features/courses/types";
import { useWakeLock } from "../../features/device/useWakeLock";
import { useGeolocation } from "../../features/gps/useGeolocation";
import { usePermission } from "../../features/permissions/usePermission";
import {
  saveHoleSetup,
  saveScore,
  setCurrentHole,
} from "../../features/play/round";
import type { HoleScore } from "../../features/play/scoring";
import { formatDistance } from "../../features/play/units";
import type { DistanceUnit } from "../../features/settings/settings";
import { useSettings } from "../../features/settings/SettingsProvider";
import { HoleDistances } from "./HoleDistances";
import { HolePlanner } from "./HolePlanner";
import { ScoreForm } from "./ScoreForm";
import { ShotTracker } from "./ShotTracker";
import { useRoundView } from "./useRound";
import type { RoundHole, RoundView } from "./useRound";

import styles from "./RoundPage.module.css";

/** F08 RG1 : rayon autour du départ suivant qui déclenche la proposition */
const NEXT_TEE_RADIUS_M = 30;

const formatToPar = (value: number): string => {
  if (value === 0) {
    return "par";
  }
  return value > 0 ? `+${value}` : `−${Math.abs(value)}`;
};

interface NextHoleBannerProps {
  currentNumber: number;
  nextNumber: number;
  hasScore: boolean;
  onGoNext: () => void;
  onScore: () => void;
  onDismiss: () => void;
}

/** F08 RG1 et RG3 : proposition de changement de trou, ou invite à saisir le score manquant */
const NextHoleBanner = ({
  currentNumber,
  nextNumber,
  hasScore,
  onGoNext,
  onScore,
  onDismiss,
}: NextHoleBannerProps): ReactElement => (
  <StatusBanner
    actions={
      <>
        {hasScore ? (
          <Button onClick={onGoNext}>Passer au trou {nextNumber}</Button>
        ) : (
          <Button onClick={onScore}>Saisir le score</Button>
        )}
        <Button onClick={onDismiss} variant="secondary">
          Ignorer
        </Button>
      </>
    }
    className={styles.banner}
    message={
      hasScore
        ? `Tu es au départ du trou ${nextNumber}.`
        : `Tu es au départ du trou ${nextNumber}, mais le score du trou ${currentNumber} n’est pas saisi.`
    }
    tone="info"
  />
);

const holeSummary = (current: RoundHole, unit: DistanceUnit): string =>
  [
    current.par ? `Par ${current.par}` : "Par non renseigné",
    current.handicap ? `handicap ${current.handicap}` : null,
    current.hole.length > 0 ? formatDistance(current.hole.length, unit) : null,
  ]
    .filter(Boolean)
    .join(" · ");

const RoundInPlay = ({ view }: { view: RoundView }): ReactElement => {
  const { round, course, holes, totals } = view;
  const announce = useAnnounce();
  const { settings } = useSettings();
  const { status: permission, request } = usePermission("geolocation");
  const [gpsWanted, setGpsWanted] = useState(false);
  // Autorisation déjà accordée : suivi immédiat
  const gps = useGeolocation(gpsWanted || permission === "granted");
  const [dismissedFor, setDismissedFor] = useState<number | null>(null);
  const scoreHeadingRef = useRef<HTMLHeadingElement>(null);
  useWakeLock(settings.keepAwake);

  const index = Math.min(round.current, holes.length - 1);
  const current = holes[index];
  const next = holes[index + 1];
  const hole = current?.hole;
  const holeNumber = hole?.ref ?? index + 1;
  const player: LonLat | undefined =
    gps.status === "ok" ? gps.fix.position : undefined;

  const goTo = async (target: number): Promise<void> => {
    const bounded = Math.max(0, Math.min(holes.length - 1, target));
    await setCurrentHole(round.id, bounded);
    const targetHole = holes[bounded];
    announce(
      `Trou ${targetHole?.hole.ref ?? bounded + 1}${targetHole?.par ? `, par ${targetHole.par}` : ""}`
    );
    window.scrollTo({ top: 0 });
  };

  // F08 RG1 : le joueur arrive au départ suivant
  const nearNextTee = useMemo(() => {
    if (!(player && next && next.hole.line.length > 0)) {
      return false;
    }
    const starts: LonLat[] = [
      next.hole.line[0] as LonLat,
      ...course.tees
        .filter((t) => next.hole.teeIds.includes(t.id))
        .map((t) => t.position),
    ];
    return starts.some((p) => distance(player, p) < NEXT_TEE_RADIUS_M);
  }, [player, next, course.tees]);

  if (!(current && hole)) {
    return <Text>Partie vide.</Text>;
  }

  const showBanner = nearNextTee && dismissedFor !== index;

  const onSave = async (score: HoleScore, par: number): Promise<void> => {
    if (current.par === null) {
      await saveHoleSetup(course.id, hole.id, { par });
    }
    await saveScore(round.id, hole.id, score);
    if (next) {
      await goTo(index + 1);
    } else {
      announce(
        "Score enregistré. Dernier trou : consulte la carte de score pour clôturer."
      );
    }
  };

  const summary = holeSummary(current, settings.unit);

  return (
    <Page title={`Trou ${holeNumber}`}>
      {showBanner && (
        <NextHoleBanner
          currentNumber={holeNumber}
          hasScore={Boolean(current.score)}
          nextNumber={next?.hole.ref ?? index + 2}
          onDismiss={() => setDismissedFor(index)}
          onGoNext={() => goTo(index + 1)}
          onScore={() => scoreHeadingRef.current?.focus()}
        />
      )}
      <div className={styles.header}>
        <Text>{summary}</Text>
        <Text variant="caption-1">
          {round.courseName}, trou {index + 1} sur {holes.length}
          {totals.played > 0
            ? `. Total : ${totals.strokes} coups${totals.toPar === null ? "" : `, ${formatToPar(totals.toPar)}`}${
                round.format === "stableford" && totals.stableford !== null
                  ? `, ${totals.stableford} points`
                  : ""
              }`
            : ""}
          .
        </Text>
      </div>

      <HoleDistances
        course={course}
        gps={gps}
        hole={hole}
        holeNumber={holeNumber}
        par={current.par}
        onEnableGps={async () => {
          await request();
          setGpsWanted(true);
        }}
        permission={permission}
      />

      <ShotTracker gps={gps} holeId={hole.id} roundId={round.id} />

      <ScoreForm
        headingRef={scoreHeadingRef}
        holeNumber={holeNumber}
        isLast={!next}
        key={`score-${hole.id}`}
        onSave={onSave}
        par={current.par}
        readOnly={round.status !== "active"}
        score={current.score}
      />

      {hole.line.length > 1 && (
        <HolePlanner
          course={course}
          hole={hole}
          holeNumber={holeNumber}
          key={`plan-${hole.id}`}
          player={player}
        />
      )}

      <nav aria-label="Trous" className={styles.holeNav}>
        <Button
          disabled={index === 0}
          icon={<ArrowLeft />}
          iconPosition="start"
          onClick={() => goTo(index - 1)}
          variant="secondary"
        >
          Trou précédent
        </Button>
        <Button
          disabled={!next}
          icon={<ArrowRight />}
          iconPosition="end"
          onClick={() => goTo(index + 1)}
          variant="secondary"
        >
          Trou suivant
        </Button>
        <RouterLinkButton to="/partie/carte" variant="ghost">
          Carte de score
        </RouterLinkButton>
      </nav>
    </Page>
  );
};

/** Partie en cours : vue trou et saisie du score (F07, F08, F10) */
export const RoundPage = (): ReactElement => {
  const state = useRoundView();
  if (state.status === "loading") {
    return (
      <Page title="Partie">
        <Text>Chargement de la partie…</Text>
      </Page>
    );
  }
  if (state.status === "none") {
    return (
      <Page title="Aucune partie en cours">
        <Text>Choisis un golf pour démarrer une partie.</Text>
        <RouterLinkButton to="/">Choisir un golf</RouterLinkButton>
      </Page>
    );
  }
  if (state.status === "error") {
    return (
      <Page title="Partie indisponible">
        <Text>{state.message}</Text>
      </Page>
    );
  }
  return <RoundInPlay view={state.view} />;
};
