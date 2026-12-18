import type { Meta, StoryObj } from "@storybook/react-vite";

import { Select } from "./Select";

export default {
  args: {
    label: "Golf",
    options: [
      { value: "", label: "Tous les golfs" },
      { value: "bussy", label: "Golf de Bussy-Guermantes" },
    ],
  },
  component: Select,
  title: "App/Select",
} satisfies Meta<typeof Select>;

export const Default: StoryObj<typeof Select> = {};
