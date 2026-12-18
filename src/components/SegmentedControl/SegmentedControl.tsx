import { atom } from "@frontguys/ds/atom";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { useId } from "react";

import styles from "./SegmentedControl.module.css";

const S = {
  /** Visible group label */
  Legend: atom("legend", styles.legend),
  /** Options container */
  Options: atom("div", styles.options),
  /** Option wrapper */
  Option: atom("label", styles.option),
  /** Native radio input, visually integrated into the segment */
  Input: atom("input", styles.input, { type: "radio" }),
  /** Group wrapper */
  Root: atom("fieldset", styles.root),
};

export default S;

export interface SegmentedOption<V extends string> {
  /** Submitted value */
  value: V;
  /** Visible label, also the accessible name */
  label: ReactNode;
}

interface SegmentedControlProps<V extends string> extends Omit<
  ComponentProps<typeof S.Root>,
  "onChange"
> {
  /** Group label, rendered as a native legend */
  legend: Required<ReactNode>;
  /** Radio group name, generated when omitted */
  name?: string;
  /** Mutually exclusive options, 2 to 4 recommended */
  options: SegmentedOption<V>[];
  /** Selected value (controlled) */
  value: V;
  /** Called with the newly selected value */
  onChange: (value: V) => void;
}

/**
 * Exclusive choice among a few options, built on native radio inputs.
 */
export const SegmentedControl = <V extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  ...props
}: SegmentedControlProps<V>): ReactElement => {
  const generatedName = useId();
  const groupName = name ?? generatedName;

  return (
    <S.Root {...props}>
      <S.Legend>{legend}</S.Legend>
      <S.Options>
        {options.map((option) => (
          <S.Option key={option.value}>
            <S.Input
              checked={option.value === value}
              name={groupName}
              onChange={() => onChange(option.value)}
              value={option.value}
            />
            <span>{option.label}</span>
          </S.Option>
        ))}
      </S.Options>
    </S.Root>
  );
};
