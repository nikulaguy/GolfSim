import {
  Alert,
  Badge,
  Button,
  FormField,
  Heading,
  Stack,
  Text,
} from "@frontguys/ds";
import { useLiveQuery } from "dexie-react-hooks";
import type { FormEvent, ReactElement } from "react";
import { useId, useMemo, useRef, useState } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router";

import { Page } from "../../app/Page";
import { ConfirmDialog } from "../../components/ConfirmDialog/ConfirmDialog";
import { RadioList } from "../../components/RadioList/RadioList";
import { SegmentedControl } from "../../components/SegmentedControl/SegmentedControl";
import { STATUS } from "../../features/courses/status";
import type { Course } from "../../features/courses/types";
import { useCourse } from "../../features/courses/useCourses";
import { availableTees, courseLayouts } from "../../features/play/loops";
import {
  getActiveRound,
  getCourseSetup,
  saveRating,
  startRound,
} from "../../features/play/round";
import type { CourseSetup, RoundFormat } from "../../features/play/round";
import { useSettings } from "../../features/settings/SettingsProvider";
import { OfflineRow } from "./OfflineRow";

import styles from "./CoursePage.module.css";

const NO_TEE = "aucun";
const EIGHTEEN = 18;
const NINE = 9;

const FORMAT_OPTIONS: { value: RoundFormat; label: string }[] = [
  { value: "stroke", label: "Stroke play" },
  { value: "stableford", label: "Stableford" },
];

/** Nombre décimal saisi (virgule acceptée), null si vide ou invalide */
const parseDecimal = (value: FormDataEntryValue | null): number | null => {
  const text = String(value ?? "").trim();
  const parsed = Number(text.replace(",", "."));
  return text !== "" && Number.isFinite(parsed) ? parsed : null;
};

const toFrench = (value: number | null | undefined): string =>
  value?.toString().replace(".", ",") ?? "";

const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

interface SetupFormProps {
  course: Course;
  setup: CourseSetup;
}

/** Départ retenu : choix en cours, sinon départ habituel, sinon le premier disponible */
const pickTee = (
  choice: string | undefined,
  usual: string | null,
  tees: string[]
): string => {
  if (choice && (choice === NO_TEE || tees.includes(choice))) {
    return choice;
  }
  if (usual && tees.includes(usual)) {
    return usual;
  }
  return tees[0] ?? NO_TEE;
};

/** Préparation de la partie (F05, F06) */
const SetupForm = ({ course, setup }: SetupFormProps): ReactElement => {
  const navigate = useNavigate();
  const { settings, update } = useSettings();
  const formRef = useRef<HTMLFormElement>(null);
  const layouts = useMemo(() => courseLayouts(course), [course]);
  const [layoutId, setLayoutId] = useState(layouts[0]?.id ?? "");
  const layout = layouts.find((l) => l.id === layoutId) ?? layouts[0];
  const tees = useMemo(
    () => (layout ? availableTees(course, layout.holes) : []),
    [course, layout]
  );
  const [teeChoice, setTeeChoice] = useState<string>();
  // Le départ choisi reste valable tant qu'il existe sur le parcours sélectionné
  const tee = pickTee(teeChoice, settings.usualTee, tees);
  const [startAt, setStartAt] = useState<"1" | "10">("1");
  const [format, setFormat] = useState<RoundFormat>("stableford");
  const [confirming, setConfirming] = useState(false);
  const headingId = useId();
  const ratingKey = `${layout?.label}|${tee}`;
  const rating = setup.ratings[ratingKey];

  const start = async (): Promise<void> => {
    const form = formRef.current;
    if (!(layout && form)) {
      return;
    }
    const data = new FormData(form);
    const slope = parseDecimal(data.get("slope"));
    const courseRating = parseDecimal(data.get("sss"));
    const index = parseDecimal(data.get("index"));
    await saveRating(course.id, ratingKey, { slope, courseRating });
    update({ handicapIndex: index });
    const holes =
      layout.holes.length === EIGHTEEN && startAt === "10"
        ? [...layout.holes.slice(NINE), ...layout.holes.slice(0, NINE)]
        : layout.holes;
    await startRound({
      courseId: course.id,
      courseName: course.name,
      layoutLabel: layout.label,
      holeIds: holes.map((h) => h.id),
      tee: tee === NO_TEE ? null : tee,
      format,
      index,
      slope,
      courseRating,
      current: 0,
    });
    navigate("/partie");
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (await getActiveRound()) {
      setConfirming(true);
      return;
    }
    await start();
  };

  return (
    <section aria-labelledby={headingId} className={styles.full}>
      <Stack as="form" gap={6} onSubmit={onSubmit} ref={formRef}>
        <Heading as="h2" id={headingId} variant="h5">
          Préparer la partie
        </Heading>
        <RadioList
          legend="Parcours"
          onChange={setLayoutId}
          options={layouts.map((l) => ({ value: l.id, label: l.label }))}
          value={layout?.id ?? null}
        />
        {layout?.holes.length === EIGHTEEN && (
          <SegmentedControl
            legend="Trou de départ"
            onChange={setStartAt}
            options={[
              { value: "1", label: "Trou 1" },
              { value: "10", label: "Trou 10" },
            ]}
            value={startAt}
          />
        )}
        {tees.length > 0 && (
          <RadioList
            legend="Départ"
            onChange={setTeeChoice}
            options={[
              ...tees.map((t) => ({ value: t, label: t })),
              { value: NO_TEE, label: "Autre ou non renseigné" },
            ]}
            value={tee}
          />
        )}
        <div className={styles.fields} key={ratingKey}>
          <FormField
            caption="Sur la carte de score du golf, pour ce départ."
            defaultValue={rating?.slope?.toString() ?? ""}
            inputMode="numeric"
            label="Slope"
            max={155}
            min={55}
            name="slope"
            type="number"
          />
          <FormField
            caption={`SSS des ${layout?.holes.length ?? EIGHTEEN} trous joués, ex. 71,2.`}
            defaultValue={toFrench(rating?.courseRating)}
            inputMode="decimal"
            label="SSS"
            name="sss"
            type="text"
          />
          <FormField
            caption="Ton index WHS, ex. 18,4."
            defaultValue={toFrench(settings.handicapIndex)}
            inputMode="decimal"
            label="Index"
            name="index"
            type="text"
          />
        </div>
        <Text variant="caption-1">
          Sans Slope, SSS ou index, la partie reste possible : les coups reçus
          et le score net ne sont pas calculés.
        </Text>
        <SegmentedControl
          legend="Formule"
          onChange={setFormat}
          options={FORMAT_OPTIONS}
          value={format}
        />
        <Button type="submit">Démarrer la partie</Button>
      </Stack>
      <ConfirmDialog
        confirmLabel="Démarrer quand même"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          start();
        }}
        open={confirming}
        title="Une partie est déjà en cours"
      >
        Elle sera conservée dans l’historique et marquée incomplète.
      </ConfirmDialog>
    </section>
  );
};

/** Fiche d'un golf : statut des données, hors ligne, préparation de la partie (F04, F05, F06) */
export const CoursePage = (): ReactElement => {
  const { id } = useParams();
  const course = useCourse(id);
  const setup = useLiveQuery(() => (id ? getCourseSetup(id) : undefined), [id]);

  if (course.status === "loading") {
    return (
      <Page title="Golf">
        <Text>Chargement du golf…</Text>
      </Page>
    );
  }
  if (course.status === "error") {
    return (
      <Page title="Golf indisponible">
        <Alert message="Impossible de charger ce golf" state="error">
          Il n’est pas enregistré sur l’appareil. Connecte-toi pour le
          télécharger.
        </Alert>
      </Page>
    );
  }
  const { data } = course;
  const status = STATUS[data.status];
  return (
    <Page title={data.name}>
      <Stack gap={2}>
        <Text variant="caption-1">
          {[data.city, `${data.holes.length} trous cartographiés`]
            .filter(Boolean)
            .join(" · ")}
        </Text>
        <p className={styles.status}>
          <Badge variant={status.variant}>{status.label}</Badge>
          <span>{status.explanation}</span>
        </p>
        <Text variant="caption-2">
          Données OpenStreetMap du {formatDate(data.osmDate)}
          {data.elevationSource ? `, altitude ${data.elevationSource}` : ""}.
        </Text>
        {data.status !== "complete" && (
          <Text variant="body-2">
            <RouterLink
              className={styles.link}
              to={`/golf/${data.id}/contribuer`}
            >
              Compléter ce golf dans OpenStreetMap
            </RouterLink>
          </Text>
        )}
      </Stack>
      <OfflineRow course={data} />
      {setup && <SetupForm course={data} setup={setup} />}
    </Page>
  );
};
