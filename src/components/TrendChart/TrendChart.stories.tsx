import type { Meta, StoryObj } from "@storybook/react-vite";

import { TrendChart } from "./TrendChart";

export default {
  args: {
    formatValue: (v: number) =>
      v.toLocaleString("fr-FR", { maximumFractionDigits: 1 }),
    points: [
      { label: "3 oct.", value: 22.4 },
      { label: "12 oct.", value: 19.8 },
      { label: "2 nov.", value: 21.1 },
      { label: "17 déc.", value: 17.6 },
    ],
    tableId: "tableau",
    title: "Tendance du différentiel",
  },
  component: TrendChart,
  title: "App/TrendChart",
} satisfies Meta<typeof TrendChart>;

export const Default: StoryObj<typeof TrendChart> = {};
