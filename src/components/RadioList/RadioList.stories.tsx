import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { RadioList } from "./RadioList";

const OPTIONS = [
  { value: "a", label: "La Jonchère, 18 trous" },
  {
    value: "b",
    label: "La Gondoire, 9 trous",
    caption: "Par et handicap à saisir",
  },
  { value: "c", label: "La Jonchère, trous 1 à 9" },
];

const Controlled = () => {
  const [value, setValue] = useState("a");
  return (
    <RadioList
      legend="Parcours"
      onChange={setValue}
      options={OPTIONS}
      value={value}
    />
  );
};

export default { component: Controlled, title: "App/RadioList" } satisfies Meta<
  typeof Controlled
>;

export const Default: StoryObj<typeof Controlled> = {};
