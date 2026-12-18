import { IconButton, SrOnly } from "@frontguys/ds";
import { atom } from "@frontguys/ds/atom";
import { Minus, Plus } from "@frontguys/ds/icons";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { useId, useState } from "react";

import styles from "./Stepper.module.css";

const S = {
  /** Visible label, linked to the input */
  Label: atom("label", styles.label),
  /** Buttons and input row */
  Controls: atom("div", styles.controls),
  /** Native numeric input, editable with the keyboard */
  Input: atom("input", styles.input, { inputMode: "numeric", type: "number" }),
  /** Wrapper */
  Root: atom("div", styles.root),
};

export default S;

interface StepperProps extends Omit<ComponentProps<typeof S.Root>, "onChange"> {
  /** Visible label, also used in the buttons' accessible names */
  label: string;
  /** Current value (controlled) */
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  /** Optional helper below the control */
  caption?: ReactNode;
}

/**
 * Numeric counter with large − and + buttons, for one-handed input on the course.
 * The value is announced politely after each button press.
 */
export const Stepper = ({
  label,
  value,
  min = 0,
  max = 99,
  onChange,
  caption,
  ...props
}: StepperProps): ReactElement => {
  const id = useId();
  const captionId = `${id}-caption`;
  const [announcement, setAnnouncement] = useState("");
  const set = (next: number): void => {
    const clamped = Math.min(max, Math.max(min, next));
    onChange(clamped);
    setAnnouncement(`${label} : ${clamped}`);
  };

  return (
    <S.Root {...props}>
      <S.Label htmlFor={id}>{label}</S.Label>
      <S.Controls>
        <IconButton
          aria-label={`${label}, retirer 1`}
          disabled={value <= min}
          onClick={() => set(value - 1)}
          variant="secondary"
        >
          <Minus />
        </IconButton>
        <S.Input
          aria-describedby={caption ? captionId : undefined}
          id={id}
          max={max}
          min={min}
          onChange={(event) => {
            const next = Math.trunc(Number(event.currentTarget.value));
            if (event.currentTarget.value !== "" && Number.isFinite(next)) {
              onChange(Math.min(max, Math.max(min, next)));
            }
          }}
          value={value}
        />
        <IconButton
          aria-label={`${label}, ajouter 1`}
          disabled={value >= max}
          onClick={() => set(value + 1)}
          variant="secondary"
        >
          <Plus />
        </IconButton>
      </S.Controls>
      {caption && (
        <span className={styles.caption} id={captionId}>
          {caption}
        </span>
      )}
      {/* role="status" plutôt que <output> : <output> n'est pas exposé comme région live par tous les couples navigateur et lecteur d'écran */}
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role */}
      <SrOnly aria-atomic="true" role="status">
        {announcement}
      </SrOnly>
    </S.Root>
  );
};
