import type { Meta, StoryObj } from "@storybook/react-vite";

import { SkipLink } from "./SkipLink";

export default {
  args: { children: "Aller au contenu", href: "#contenu" },
  component: SkipLink,
  title: "App/SkipLink",
} satisfies Meta<typeof SkipLink>;

type Story = StoryObj<typeof SkipLink>;

/** Hidden until focused: press Tab in the canvas */
export const Default: Story = {};
