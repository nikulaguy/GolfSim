import { Heading, Link, Text } from "@frontguys/ds";
import type { ReactElement } from "react";
import { useId } from "react";
import { useParams } from "react-router";

import { Page } from "../../app/Page";
import { idEditorUrl, missingData } from "../../features/courses/contribution";
import { GREEN_MATCH_M, TEE_MATCH_M } from "../../features/courses/matching";
import type { Course } from "../../features/courses/types";
import { useCourse } from "../../features/courses/useCourses";

import styles from "./ContributePage.module.css";

/** Liste lisible : « tous », sinon numéros dédoublonnés (plusieurs boucles peuvent partager un numéro) */
const list = (items: string[], total: number): string => {
  if (items.length === 0) {
    return "aucun";
  }
  if (items.length === total) {
    return `tous les ${total}`;
  }
  const counts = new Map<string, number>();
  for (const item of items) {
    counts.set(item, (counts.get(item) ?? 0) + 1);
  }
  return [...counts]
    .map(([item, n]) => (n > 1 ? `${item} (${n} lignes)` : item))
    .join(", ");
};

const Missing = ({ course }: { course: Course }): ReactElement => {
  const headingId = useId();
  const missing = missingData(course);
  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <Heading as="h2" id={headingId} variant="h5">
        Ce qui manque
      </Heading>
      <ul className={styles.bullets}>
        <li>
          {course.holes.length} ligne{course.holes.length > 1 ? "s" : ""} de jeu
          cartographiée{course.holes.length > 1 ? "s" : ""}.
        </li>
        <li>
          Trous sans green relié :{" "}
          {list(missing.holesWithoutGreen, course.holes.length)}.
        </li>
        <li>
          Trous sans départ relié :{" "}
          {list(missing.holesWithoutTee, course.holes.length)}.
        </li>
        <li>
          Trous sans numéro ou sans par :{" "}
          {list(missing.holesWithoutTags, course.holes.length)}.
        </li>
        <li>Obstacles cartographiés : {missing.hazardCount}.</li>
      </ul>
    </section>
  );
};

const Steps = ({ course }: { course: Course }): ReactElement => {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <Heading as="h2" id={headingId} variant="h5">
        Pas à pas
      </Heading>
      <ol className={styles.steps}>
        <li>
          Sur un ordinateur, crée un compte OpenStreetMap gratuit, puis ouvre{" "}
          <Link
            externalLabel="nouvelle fenêtre"
            href={idEditorUrl(course)}
            target="_blank"
          >
            l’éditeur iD centré sur {course.name}
          </Link>
          .
        </li>
        <li>
          Trace uniquement d’après les photos aériennes proposées par iD ou ta
          connaissance du terrain. Ne recopie jamais Google Maps ni un plan de
          parcours protégé.
        </li>
        <li>
          Greens : trace le contour de chaque green comme une zone, avec le tag{" "}
          <code>golf=green</code>. L’app relie un green à un trou si la fin de
          la ligne de jeu est à moins de {GREEN_MATCH_M} m.
        </li>
        <li>
          Départs : trace chaque départ comme une zone ou un point, avec{" "}
          <code>golf=tee</code>. L’app le relie au trou si le début de la ligne
          de jeu est à moins de {TEE_MATCH_M} m.
        </li>
        <li>
          Lignes de jeu manquantes : trace une ligne du départ au drapeau avec{" "}
          <code>golf=hole</code>, <code>ref</code> (numéro du trou),{" "}
          <code>par</code> et <code>handicap</code>. Un par 3 est une ligne
          droite, un par 4 a un point intermédiaire, un par 5 en a deux. Ne la
          relie à aucun autre élément.
        </li>
        <li>
          Obstacles : <code>golf=bunker</code> avec <code>surface=sand</code>,{" "}
          <code>golf=water_hazard</code> ou{" "}
          <code>golf=lateral_water_hazard</code>.
        </li>
        <li>
          Enregistre avec un commentaire clair, par exemple « Ajout des greens
          de {course.name} ».
        </li>
        <li>
          Dans le projet, lance <code>pnpm data --refresh</code> puis
          reconstruis l’app : tes ajouts sont pris en compte à ce build.
        </li>
      </ol>
      <Text variant="caption-1">
        Référence : pages <code>Key:golf</code> et <code>Tag:golf=hole</code> du
        wiki OpenStreetMap.
      </Text>
    </section>
  );
};

/** Guide de contribution OSM pour un golf incomplet (F23) */
export const ContributePage = (): ReactElement => {
  const { id } = useParams();
  const course = useCourse(id);
  if (course.status !== "ok") {
    return (
      <Page title="Compléter un golf">
        <Text>
          {course.status === "loading"
            ? "Chargement du golf…"
            : "Golf indisponible."}
        </Text>
      </Page>
    );
  }
  return (
    <Page title={`Compléter ${course.data.name}`}>
      <Text>
        Les distances viennent d’OpenStreetMap. En ajoutant les éléments
        manquants, tu complètes le golf pour l’app et pour tous les utilisateurs
        d’OpenStreetMap.
      </Text>
      <Missing course={course.data} />
      <Steps course={course.data} />
    </Page>
  );
};
