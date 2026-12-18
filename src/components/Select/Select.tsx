import { atom } from "@frontguys/ds/atom";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { useId } from "react";

import styles from "./Select.module.css";

const S = {
  /** Visible label */
  Label: atom("label", styles.label),
  /** Native select */
  Input: atom("select", styles.input),
  /** Wrapper */
  Root: atom("div", styles.root),
};

export default S;

interface SelectProps extends Omit<ComponentProps<typeof S.Input>, "children"> {
  label: Required<ReactNode>;
  options: { value: string; label: string }[];
}

/** Native select with a visible label, for long option lists */
export const Select = ({
  label,
  options,
  id,
  className,
  ...props
}: SelectProps): ReactElement => {
  const generated = useId();
  const inputId = id ?? generated;
  return (
    <S.Root className={className}>
      <S.Label htmlFor={inputId}>{label}</S.Label>
      <S.Input id={inputId} {...props}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </S.Input>
    </S.Root>
  );
};
