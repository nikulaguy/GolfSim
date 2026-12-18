import { atom } from "@frontguys/ds/atom";
import type { ComponentProps, ReactElement } from "react";

import styles from "./SkipLink.module.css";

const S = atom("a", styles.root);

interface SkipLinkProps extends ComponentProps<typeof S> {
  /** Target anchor, e.g. `#contenu` */
  href: string;
  /** Link text */
  children: string;
}

/**
 * Skip link to the main content (RGAA 12.7). Hidden until focused.
 */
export const SkipLink = (
  props: SkipLinkProps
): ReactElement<SkipLinkProps, "a"> => <S {...props} />;
