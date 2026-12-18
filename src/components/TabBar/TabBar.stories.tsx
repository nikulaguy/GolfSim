import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";

import { Flag } from "../../assets/icons/Flag/Flag";
import { Gear } from "../../assets/icons/Gear/Gear";
import { History } from "../../assets/icons/History/History";
import { Video } from "../../assets/icons/Video/Video";
import { TabBar } from "./TabBar";

const ITEMS = [
  { to: "/", label: "Jouer", icon: <Flag />, end: true },
  { to: "/swing", label: "Swing", icon: <Video /> },
  { to: "/historique", label: "Historique", icon: <History /> },
  { to: "/reglages", label: "Réglages", icon: <Gear /> },
];

export default {
  args: { "aria-label": "Navigation principale", items: ITEMS },
  component: TabBar,
  decorators: [
    (Story, { parameters }) => (
      <MemoryRouter initialEntries={[parameters.path ?? "/"]}>
        <Story />
      </MemoryRouter>
    ),
  ],
  parameters: { layout: "fullscreen" },
  title: "App/TabBar",
} satisfies Meta<typeof TabBar>;

type Story = StoryObj<typeof TabBar>;

/** First destination current */
export const Default: Story = {};

/** Another destination current */
export const SettingsCurrent: Story = {
  parameters: { path: "/reglages" },
};

/** Three destinations */
export const ThreeItems: Story = {
  args: { items: ITEMS.slice(0, 3) },
};
