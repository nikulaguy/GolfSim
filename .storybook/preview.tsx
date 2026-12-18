import "../src/styles/global.css";
import type { Preview } from "@storybook/react-vite";

const preview: Preview = {
  tags: ["autodocs"],
  parameters: {
    // Les violations axe font échouer les tests de stories
    a11y: { test: "error" },
  },
};

export default preview;
