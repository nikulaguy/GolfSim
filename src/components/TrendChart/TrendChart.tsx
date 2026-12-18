import { atom } from "@frontguys/ds/atom";
import type { ComponentProps, ReactElement } from "react";
import { useState } from "react";

import styles from "./TrendChart.module.css";

const T = {
  /** Chart wrapper */
  Root: atom("figure", styles.root),
  /** Caption, also the chart's name */
  Caption: atom("figcaption", styles.caption),
};

export default T;

export interface TrendPoint {
  /** Libellé de l'axe et de l'infobulle (ex. date) */
  label: string;
  value: number;
}

interface TrendChartProps extends ComponentProps<typeof T.Root> {
  title: string;
  /** Points du plus ancien au plus récent */
  points: TrendPoint[];
  formatValue: (value: number) => string;
  /** Id du tableau qui présente les mêmes données (F12 RG1) */
  tableId: string;
}

const WIDTH = 320;
const HEIGHT = 160;
const PAD = { top: 16, right: 16, bottom: 28, left: 40 };
const MARKER_R = 4;
const HIT_R = 14;

/**
 * Single-series line chart, oldest to newest. Hover or focus a point to read its value;
 * the same data is always available in the linked table.
 */
export const TrendChart = ({
  title,
  points,
  formatValue,
  tableId,
  ...props
}: TrendChartProps): ReactElement => {
  const [active, setActive] = useState<number | null>(null);
  const values = points.map((p) => p.value);
  const min = Math.floor(Math.min(...values));
  const max = Math.ceil(Math.max(...values));
  const span = Math.max(1, max - min);
  const x = (i: number): number =>
    PAD.left +
    (points.length === 1 ? 0.5 : i / (points.length - 1)) *
      (WIDTH - PAD.left - PAD.right);
  const y = (v: number): number =>
    PAD.top + (1 - (v - min) / span) * (HEIGHT - PAD.top - PAD.bottom);
  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.value)}`)
    .join(" ");
  const [first] = points;
  const last = points.at(-1);
  const summary =
    first && last
      ? `${title} : de ${formatValue(first.value)} à ${formatValue(last.value)} sur ${points.length} parties. Détail dans le tableau des parties.`
      : title;
  const current = active === null ? null : points[active];

  return (
    <T.Root {...props}>
      <T.Caption>{title}</T.Caption>
      {/* Un <svg> ne peut pas devenir <img> : role="img" et aria-label en font une image nommée, décrite par le tableau */}
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role */}
      <svg
        aria-describedby={tableId}
        aria-label={summary}
        className={styles.svg}
        role="img"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      >
        {[min, max].map((v) => (
          <g key={v}>
            <line
              className={styles.grid}
              x1={PAD.left}
              x2={WIDTH - PAD.right}
              y1={y(v)}
              y2={y(v)}
            />
            <text
              className={styles.axis}
              textAnchor="end"
              x={PAD.left - 6}
              y={y(v) + 4}
            >
              {formatValue(v)}
            </text>
          </g>
        ))}
        <path className={styles.line} d={path} />
        {points.map((p, i) => (
          // oxlint-disable-next-line react/no-array-index-key
          <g
            key={i}
            onPointerEnter={() => setActive(i)}
            onPointerLeave={() => setActive(null)}
          >
            <circle
              className={styles.hit}
              cx={x(i)}
              cy={y(p.value)}
              r={HIT_R}
            />
            <circle
              className={styles.marker}
              cx={x(i)}
              cy={y(p.value)}
              r={active === i ? MARKER_R + 2 : MARKER_R}
            />
          </g>
        ))}
        {first && (
          <text
            className={styles.axis}
            textAnchor="start"
            x={PAD.left}
            y={HEIGHT - 8}
          >
            {first.label}
          </text>
        )}
        {last && points.length > 1 && (
          <text
            className={styles.axis}
            textAnchor="end"
            x={WIDTH - PAD.right}
            y={HEIGHT - 8}
          >
            {last.label}
          </text>
        )}
        {current && active !== null && (
          <g aria-hidden="true" className={styles.tooltip}>
            <text
              textAnchor="middle"
              x={Math.min(Math.max(x(active), 60), WIDTH - 60)}
              y={Math.max(y(current.value) - 12, 12)}
            >
              {current.label} : {formatValue(current.value)}
            </text>
          </g>
        )}
      </svg>
    </T.Root>
  );
};
