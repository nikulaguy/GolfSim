import { Alert, Button, FormField, Heading, Stack, Text } from "@frontguys/ds";
import { useLiveQuery } from "dexie-react-hooks";
import type { ReactElement } from "react";
import { useDeferredValue, useId, useMemo, useState } from "react";

import { Page } from "../app/Page";
import { RouterLinkButton } from "../app/RouterLinkButton";
import { CourseListItem } from "../components/CourseListItem/CourseListItem";
import { db } from "../db";
import { distance } from "../features/courses/geo";
import { STATUS } from "../features/courses/status";
import type { CourseSummary } from "../features/courses/types";
import { useCourseIndex } from "../features/courses/useCourses";
import { useGeolocation } from "../features/gps/useGeolocation";
import { usePermission } from "../features/permissions/usePermission";
import { getActiveRound, toggleFavorite } from "../features/play/round";
import { ExportReminder } from "./history/BackupSection";

import styles from "./PlayPage.module.css";

const normalize = (value: string): string =>
  value
    .normalize("NFD")
    .replaceAll(/\p{Diacritic}/gu, "")
    .toLowerCase();

const formatKm = (meters: number): string =>
  `${(meters / 1000).toLocaleString("fr-FR", { maximumFractionDigits: meters < 10_000 ? 1 : 0 })} km`;

const ActiveRound = (): ReactElement | null => {
  const round = useLiveQuery(getActiveRound);
  const headingId = useId();
  if (!round) {
    return null;
  }
  return (
    <Stack
      aria-labelledby={headingId}
      as="section"
      className={styles.active}
      gap={3}
    >
      <Heading as="h2" id={headingId} variant="h5">
        Partie en cours
      </Heading>
      <Text>
        {round.courseName}, {round.layoutLabel}. Trou {round.current + 1} sur{" "}
        {round.holeIds.length}.
      </Text>
      <RouterLinkButton to="/partie">Reprendre la partie</RouterLinkButton>
    </Stack>
  );
};

/** Accueil « Jouer » : reprise de partie et choix du golf (F04) */
export const PlayPage = (): ReactElement => {
  const index = useCourseIndex();
  const closedRounds = useLiveQuery(
    async () => {
      const rounds = await db.rounds
        .where("status")
        .anyOf("finished", "abandoned")
        .toArray();
      return rounds.map((r) => r.startedAt);
    },
    [],
    []
  );
  const favorites = useLiveQuery(() => db.favorites.toArray(), [], []);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const { status: gpsPermission, request } = usePermission("geolocation");
  const [gpsWanted, setGpsWanted] = useState(false);
  // Autorisation déjà accordée : suivi immédiat
  const gps = useGeolocation(gpsWanted || gpsPermission === "granted");
  const listHeadingId = useId();
  const favHeadingId = useId();

  const player = gps.status === "ok" ? gps.fix.position : undefined;
  const favoriteIds = useMemo(
    () => new Set(favorites.map((f) => f.courseId)),
    [favorites]
  );

  const courses = useMemo(() => {
    if (index.status !== "ok") {
      return [];
    }
    const q = normalize(deferredQuery.trim());
    const withDistance = index.data.courses
      .filter((c) => !q || normalize(`${c.name} ${c.city ?? ""}`).includes(q))
      .map((c) => ({
        course: c,
        meters: player ? distance(player, c.center) : null,
      }));
    return withDistance.toSorted((a, b) =>
      a.meters !== null && b.meters !== null
        ? a.meters - b.meters
        : a.course.name.localeCompare(b.course.name, "fr")
    );
  }, [index, deferredQuery, player]);

  const renderItem = ({
    course,
    meters,
  }: {
    course: CourseSummary;
    meters: number | null;
  }) => (
    <CourseListItem
      favorite={favoriteIds.has(course.id)}
      key={course.id}
      meta={[
        course.city,
        meters === null ? null : formatKm(meters),
        `${course.holeCount} trous`,
      ]
        .filter(Boolean)
        .join(" · ")}
      name={course.name}
      onToggleFavorite={() => toggleFavorite(course.id)}
      status={STATUS[course.status]}
      to={`/golf/${course.id}`}
    />
  );

  const favoriteCourses = courses.filter(({ course }) =>
    favoriteIds.has(course.id)
  );
  const otherCourses = courses.filter(
    ({ course }) => !favoriteIds.has(course.id)
  );

  return (
    <Page title="Jouer">
      <ActiveRound />
      <ExportReminder closedRounds={closedRounds} />
      <Stack as="search" className={styles.full} gap={3}>
        <FormField
          autoComplete="off"
          caption="Nom du golf ou commune"
          label="Rechercher un golf"
          onChange={(event) => setQuery(event.currentTarget.value)}
          type="search"
          value={query}
        />
        {!player &&
          gpsPermission !== "denied" &&
          gpsPermission !== "unsupported" && (
            <Button
              onClick={async () => {
                await request();
                setGpsWanted(true);
              }}
              variant="secondary"
            >
              Trier par distance
            </Button>
          )}
        {gps.status === "waiting" && (
          <Text variant="caption-1">Recherche de ta position…</Text>
        )}
      </Stack>

      {index.status === "loading" && <Text>Chargement des golfs…</Text>}
      {index.status === "error" && (
        <Alert message="Liste des golfs indisponible" state="error">
          Connecte-toi une première fois pour la télécharger.
        </Alert>
      )}
      {index.status === "ok" && (
        <>
          {/* Nombre de résultats annoncé sans déplacer le focus (RGAA 7.5) */}
          {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role */}
          <p className={styles.count} role="status">
            {courses.length} golf{courses.length > 1 ? "s" : ""}
            {player
              ? ", du plus proche au plus lointain"
              : ", par ordre alphabétique"}
          </p>
          {favoriteCourses.length > 0 && (
            <section aria-labelledby={favHeadingId} className={styles.full}>
              <Heading as="h2" id={favHeadingId} variant="h5">
                Favoris
              </Heading>
              <ul className={styles.list}>{favoriteCourses.map(renderItem)}</ul>
            </section>
          )}
          <section aria-labelledby={listHeadingId} className={styles.full}>
            <Heading as="h2" id={listHeadingId} variant="h5">
              {favoriteCourses.length > 0
                ? "Autres golfs"
                : "Golfs d’Île-de-France"}
            </Heading>
            <ul className={styles.list}>{otherCourses.map(renderItem)}</ul>
          </section>
        </>
      )}
    </Page>
  );
};
