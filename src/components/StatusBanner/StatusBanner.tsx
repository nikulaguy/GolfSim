import { atom, cv } from "@frontguys/ds/atom";
import type { ComponentProps, ReactElement, ReactNode } from "react";

import styles from "./StatusBanner.module.css";

export const [statusBanner, statusBannerProps] = cv(styles.root, {
  defaultVariants: { tone: "info" },
  variants: {
    /** Visual tone */
    tone: { info: styles.info, warning: styles.warning },
  },
});

const S = {
  /** Optional actions */
  Actions: atom("div", styles.actions),
  /** Message text */
  Message: atom("p", styles.message),
  /** Non-modal banner, exposed as a status message */
  Root: atom("div", statusBanner, statusBannerProps),
};

export default S;

interface StatusBannerProps extends ComponentProps<typeof S.Root> {
  /** Short message */
  message: Required<ReactNode>;
  /** Optional buttons, e.g. update and dismiss */
  actions?: ReactNode;
}

/**
 * Non-blocking app-level message (offline, update available). Announced politely, never steals focus.
 */
export const StatusBanner = ({
  message,
  actions,
  ...props
}: StatusBannerProps): ReactElement<StatusBannerProps, "div"> => (
  // role="status" plutôt que <output> : <output> n'est pas exposé comme région live par tous les couples navigateur et lecteur d'écran
  // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
  <S.Root role="status" {...props}>
    <S.Message>{message}</S.Message>
    {actions && <S.Actions>{actions}</S.Actions>}
  </S.Root>
);
