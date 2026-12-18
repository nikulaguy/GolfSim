import { Button, Heading, SrOnly, Text } from "@frontguys/ds";
import type { FormEvent, ReactElement, Ref } from "react";
import { useId, useState } from "react";

import { SegmentedControl } from "../../components/SegmentedControl/SegmentedControl";
import { Stepper } from "../../components/Stepper/Stepper";
import type { HoleScore } from "../../features/play/scoring";
import { greenInRegulation } from "../../features/play/scoring";

import styles from "./RoundPage.module.css";

type Fairway = NonNullable<HoleScore["fairway"]> | "none";

const FAIRWAY_OPTIONS: { value: Fairway; label: string }[] = [
  { value: "left", label: "Gauche" },
  { value: "center", label: "Touché" },
  { value: "right", label: "Droite" },
  { value: "none", label: "Non noté" },
];

const DEFAULT_PAR = 4;

/** Valeurs de départ : score déjà saisi, sinon coups au par et 2 putts */
const initialValues = (par: number | null, score: HoleScore | undefined) => ({
  par: par ?? DEFAULT_PAR,
  strokes: score?.strokes ?? par ?? DEFAULT_PAR,
  putts: score?.putts ?? 2,
  fairway: (score?.fairway ?? "none") as Fairway,
  penalties: score?.penalties ?? 0,
  bunkers: score?.bunkers ?? 0,
});

interface ScoreFormProps {
  holeNumber: number;
  par: number | null;
  score: HoleScore | undefined;
  /** Dernier trou de la partie : pas de passage au suivant */
  isLast: boolean;
  readOnly: boolean;
  onSave: (score: HoleScore, par: number) => void;
  headingRef?: Ref<HTMLHeadingElement>;
}

/**
 * Saisie du score (F10). Coups pré-remplis au par : le cas courant se fait en 1 à 3 touches.
 */
export const ScoreForm = ({
  holeNumber,
  par,
  score,
  isLast,
  readOnly,
  onSave,
  headingRef,
}: ScoreFormProps): ReactElement => {
  const headingId = useId();
  // Lu au premier rendu seulement : le formulaire est remonté à chaque trou (key)
  const initial = initialValues(par, score);
  const [holePar, setHolePar] = useState(initial.par);
  const [strokes, setStrokes] = useState(initial.strokes);
  const [putts, setPutts] = useState(initial.putts);
  const [fairway, setFairway] = useState<Fairway>(initial.fairway);
  const [penalties, setPenalties] = useState(initial.penalties);
  const [bunkers, setBunkers] = useState(initial.bunkers);
  const current: HoleScore = {
    strokes,
    putts,
    fairway: fairway === "none" || holePar === 3 ? undefined : fairway,
    penalties,
    bunkers,
  };
  const gir = greenInRegulation(holePar, current);

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSave(current, holePar);
  };

  return (
    <section aria-labelledby={headingId} className={styles.score}>
      <form className={styles.stack} onSubmit={onSubmit}>
        <Heading
          as="h2"
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          variant="h5"
        >
          Score du trou {holeNumber}
        </Heading>
        {readOnly && (
          <Text variant="caption-1">
            Partie clôturée : rouvre-la depuis l’historique pour modifier.
          </Text>
        )}
        <fieldset className={styles.fieldset} disabled={readOnly}>
          <legend>
            <SrOnly>Score du trou {holeNumber}</SrOnly>
          </legend>
          {par === null && (
            <Stepper
              caption="Par absent de la carte : mémorisé pour les prochaines parties."
              label="Par du trou"
              max={6}
              min={3}
              onChange={(value) => {
                setHolePar(value);
                if (!score) {
                  setStrokes(value);
                }
              }}
              value={holePar}
            />
          )}
          <Stepper
            label="Coups"
            max={20}
            min={1}
            onChange={setStrokes}
            value={strokes}
          />
          <Stepper
            label="Putts"
            max={10}
            min={0}
            onChange={setPutts}
            value={putts}
          />
          {holePar > 3 && (
            <SegmentedControl
              legend="Fairway"
              onChange={setFairway}
              options={FAIRWAY_OPTIONS}
              value={fairway}
            />
          )}
          <Stepper
            label="Pénalités"
            max={10}
            min={0}
            onChange={setPenalties}
            value={penalties}
          />
          <Stepper
            label="Coups de bunker"
            max={10}
            min={0}
            onChange={setBunkers}
            value={bunkers}
          />
          <p className={styles.meta}>
            Green en régulation : {gir ? "oui" : "non"}.
          </p>
        </fieldset>
        {!readOnly && (
          <Button type="submit">
            {isLast ? "Enregistrer le score" : "Enregistrer et trou suivant"}
          </Button>
        )}
      </form>
    </section>
  );
};
