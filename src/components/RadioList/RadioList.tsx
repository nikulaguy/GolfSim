import { atom } from "@frontguys/ds/atom";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { useId } from "react";

import styles from "./RadioList.module.css";

const R = {
  /** Visible group label */
  Legend: atom("legend", styles.legend),
  /** Option row */
  Option: atom("label", styles.option),
  /** Native radio */
  Input: atom("input", styles.input, { type: "radio" }),
  /** Option texts */
  Texts: atom("span", styles.texts),
  /** Option caption */
  Caption: atom("span", styles.caption),
  /** Group wrapper */
  Root: atom("fieldset", styles.root),
};

export default R;

export interface RadioListOption<V extends string> {
  value: V;
  label: ReactNode;
  caption?: ReactNode;
}

interface RadioListProps<V extends string> extends Omit<
  ComponentProps<typeof R.Root>,
  "onChange"
> {
  /** Group label, rendered as a native legend */
  legend: Required<ReactNode>;
  name?: string;
  options: RadioListOption<V>[];
  value: V | null;
  onChange: (value: V) => void;
}

/**
 * Vertical list of exclusive choices, for longer option sets than SegmentedControl.
 */
export const RadioList = <V extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  ...props
}: RadioListProps<V>): ReactElement => {
  const generated = useId();
  return (
    <R.Root {...props}>
      <R.Legend>{legend}</R.Legend>
      {options.map((option) => (
        <R.Option key={option.value}>
          <R.Input
            checked={option.value === value}
            name={name ?? generated}
            onChange={() => onChange(option.value)}
            value={option.value}
          />
          <R.Texts>
            {option.label}
            {option.caption && <R.Caption>{option.caption}</R.Caption>}
          </R.Texts>
        </R.Option>
      ))}
    </R.Root>
  );
};
