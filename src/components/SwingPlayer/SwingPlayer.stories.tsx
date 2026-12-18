import type { Meta, StoryObj } from "@storybook/react-vite";

import type { Landmark, PoseFrame } from "../../features/swing/analysis";
import { SwingPlayer } from "./SwingPlayer";

const pose: Landmark[] = Array.from({ length: 33 }, (_, i) => ({
  x: 0.5 + (i % 2 === 0 ? -0.08 : 0.08),
  y: 0.2 + (Math.floor(i / 2) / 16) * 0.7,
  z: 0,
  v: 1,
}));
const frames: PoseFrame[] = [{ t: 0, image: pose, world: null }];

const meta: Meta<typeof SwingPlayer> = {
  title: "Local/SwingPlayer",
  component: SwingPlayer,
  args: {
    src: "",
    frames,
    aspect: 9 / 16,
    showSkeleton: true,
    label: "Vidéo du swing",
    trim: null,
  },
};

export default meta;

export const WithSkeleton: StoryObj<typeof SwingPlayer> = {};

export const WithoutSkeleton: StoryObj<typeof SwingPlayer> = {
  args: { showSkeleton: false },
};
