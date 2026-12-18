import { Button } from "@frontguys/ds";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { StatusBanner } from "./StatusBanner";

export default {
  args: { message: "Une nouvelle version de l’app est disponible." },
  component: StatusBanner,
  parameters: { layout: "fullscreen" },
  title: "App/StatusBanner",
} satisfies Meta<typeof StatusBanner>;

type Story = StoryObj<typeof StatusBanner>;

/** Information tone */
export const Default: Story = {};

/** Warning tone */
export const Warning: Story = {
  args: {
    message: "Hors ligne. Les golfs téléchargés restent disponibles.",
    tone: "warning",
  },
};

/** With actions */
export const WithActions: Story = {
  args: {
    actions: (
      <>
        <Button size="small">Mettre à jour</Button>
        <Button size="small" variant="ghost">
          Plus tard
        </Button>
      </>
    ),
  },
};
