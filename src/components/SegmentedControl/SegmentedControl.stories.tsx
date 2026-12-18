import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentProps } from "react";
import { useState } from "react";

import { SegmentedControl } from "./SegmentedControl";

const THEMES = [
  { value: "system", label: "Système" },
  { value: "light", label: "Clair" },
  { value: "dark", label: "Sombre" },
  { value: "sun", label: "Plein soleil" },
];

const Controlled = (args: ComponentProps<typeof SegmentedControl<string>>) => {
  const [value, setValue] = useState(args.value);
  return <SegmentedControl {...args} onChange={setValue} value={value} />;
};

export default {
  args: {
    legend: "Thème",
    options: THEMES,
    value: "system",
    onChange: () => null,
  },
  component: SegmentedControl,
  render: (args) => <Controlled {...args} />,
  title: "App/SegmentedControl",
} satisfies Meta<typeof SegmentedControl>;

type Story = StoryObj<typeof SegmentedControl>;

/** Four options */
export const Default: Story = {};

/** Two options */
export const TwoOptions: Story = {
  args: {
    legend: "Unité des distances",
    options: [
      { value: "m", label: "Mètres" },
      { value: "yd", label: "Yards" },
    ],
    value: "m",
  },
};
