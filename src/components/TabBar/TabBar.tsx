import { atom } from "@frontguys/ds/atom";
import type { ComponentProps, ReactElement } from "react";
import { NavLink } from "react-router";

import type { Icon } from "../../types/icon";

import styles from "./TabBar.module.css";

const T = {
  /** Item icon wrapper, hidden from assistive technologies */
  Icon: atom("span", styles.icon, { "aria-hidden": true }),
  /** Single destination */
  Item: atom("li", styles.item),
  /** Visible label */
  Label: atom("span", styles.label),
  /** Destinations list */
  List: atom("ul", styles.list),
  /** Navigation landmark */
  Root: atom("nav", styles.root),
};

export default T;

export interface TabBarItem {
  /** Route path */
  to: string;
  /** Visible label, also the accessible name */
  label: string;
  /** Decorative icon */
  icon: Icon;
  /** Match the path exactly, needed for the root route */
  end?: boolean;
}

interface TabBarProps extends ComponentProps<typeof T.Root> {
  /** Accessible name of the navigation landmark */
  "aria-label": string;
  /** Destinations, 3 to 5 recommended */
  items: TabBarItem[];
}

/**
 * Bottom navigation bar for the main app sections. Current page exposed with `aria-current="page"`.
 */
export const TabBar = ({
  items,
  ...props
}: TabBarProps): ReactElement<TabBarProps, "nav"> => (
  <T.Root {...props}>
    <T.List>
      {items.map(({ to, label, icon, end }) => (
        <T.Item key={to}>
          <NavLink className={styles.link} end={end} to={to}>
            <T.Icon>{icon}</T.Icon>
            <T.Label>{label}</T.Label>
          </NavLink>
        </T.Item>
      ))}
    </T.List>
  </T.Root>
);
