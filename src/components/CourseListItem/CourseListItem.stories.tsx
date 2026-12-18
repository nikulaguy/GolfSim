import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { fn } from "storybook/test";

import { CourseListItem } from "./CourseListItem";

export default {
  args: {
    favorite: false,
    meta: "Bussy-Saint-Martin · 12 km · 27 trous",
    name: "Golf de Bussy-Guermantes",
    onToggleFavorite: fn(),
    status: { label: "Complet", variant: "primary" },
    to: "/golf/bussy",
  },
  component: CourseListItem,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          <Story />
        </ul>
      </MemoryRouter>
    ),
  ],
  title: "App/CourseListItem",
} satisfies Meta<typeof CourseListItem>;

type Story = StoryObj<typeof CourseListItem>;

export const Default: Story = {};
export const Favorite: Story = { args: { favorite: true } };
