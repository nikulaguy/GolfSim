import { Badge, IconButton } from "@frontguys/ds";
import { atom } from "@frontguys/ds/atom";
import { Star } from "@frontguys/ds/icons";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { Link } from "react-router";

import styles from "./CourseListItem.module.css";

const C = {
  /** Name and details */
  Main: atom("div", styles.main),
  /** Secondary line: city, distance */
  Meta: atom("p", styles.meta),
  /** List item */
  Root: atom("li", styles.root),
};

export default C;

interface CourseListItemProps extends ComponentProps<typeof C.Root> {
  name: string;
  to: string;
  meta: ReactNode;
  status: { label: string; variant: ComponentProps<typeof Badge>["variant"] };
  favorite: boolean;
  onToggleFavorite: () => void;
}

/**
 * Course row: link to the course, data status badge, favourite toggle button.
 */
export const CourseListItem = ({
  name,
  to,
  meta,
  status,
  favorite,
  onToggleFavorite,
  ...props
}: CourseListItemProps): ReactElement => (
  <C.Root {...props}>
    <C.Main>
      <Link className={styles.link} to={to}>
        {name}
      </Link>
      <C.Meta>
        {meta}
        <Badge variant={status.variant}>{status.label}</Badge>
      </C.Meta>
    </C.Main>
    <IconButton
      aria-label={`Favori : ${name}`}
      aria-pressed={favorite}
      onClick={onToggleFavorite}
      variant={favorite ? "primary" : "ghost"}
    >
      <Star />
    </IconButton>
  </C.Root>
);
