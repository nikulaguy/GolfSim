import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Stepper } from "./Stepper";

const Controlled = (args: {
  label: string;
  min?: number;
  max?: number;
  caption?: string;
}) => {
  const [value, setValue] = useState(4);
  return <Stepper {...args} onChange={setValue} value={value} />;
};

export default {
  args: { label: "Coups", min: 1, max: 20 },
  component: Controlled,
  title: "App/Stepper",
} satisfies Meta<typeof Controlled>;

type Story = StoryObj<typeof Controlled>;

export const Default: Story = {};
export const WithCaption: Story = {
  args: {
    label: "Par du trou",
    min: 3,
    max: 6,
    caption: "Mémorisé pour les prochaines parties.",
  },
};
