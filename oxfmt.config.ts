import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  // Généré par scripts/build-themes.mjs avant chaque dev et build
  ignorePatterns: [...(ultracite.ignorePatterns ?? []), "src/styles/themes.css"],
});
