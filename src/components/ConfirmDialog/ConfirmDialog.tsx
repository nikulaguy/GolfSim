import { Button, Heading } from "@frontguys/ds";
import { atom } from "@frontguys/ds/atom";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { useEffect, useId, useRef } from "react";

import styles from "./ConfirmDialog.module.css";

const D = {
  /** Body text */
  Body: atom("div", styles.body),
  /** Buttons row */
  Actions: atom("div", styles.actions),
  /** Native modal dialog */
  Root: atom("dialog", styles.root),
};

export default D;

interface ConfirmDialogProps extends Omit<
  ComponentProps<typeof D.Root>,
  "open" | "title"
> {
  open: boolean;
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Confirmation built on native <dialog> with showModal: focus trap, Escape and inert background come from the browser.
 * Focus starts on the cancel button, the least destructive action.
 */
export const ConfirmDialog = ({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = "Annuler",
  onConfirm,
  onCancel,
  ...props
}: ConfirmDialogProps): ReactElement => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <D.Root aria-labelledby={titleId} onClose={onCancel} ref={ref} {...props}>
      <Heading as="h2" id={titleId} variant="h5">
        {title}
      </Heading>
      {children && <D.Body>{children}</D.Body>}
      <D.Actions>
        {/* biome-ignore lint: autofocus voulu sur l'action la moins destructive */}
        {/* oxlint-disable-next-line jsx-a11y/no-autofocus */}
        <Button autoFocus onClick={onCancel} variant="secondary">
          {cancelLabel}
        </Button>
        <Button onClick={onConfirm}>{confirmLabel}</Button>
      </D.Actions>
    </D.Root>
  );
};
