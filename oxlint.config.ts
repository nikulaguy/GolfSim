import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import react from "ultracite/oxlint/react";
import vitest from "ultracite/oxlint/vitest";

export default defineConfig({
  extends: [core, react, vitest],
  rules: {
    "sort-keys": "off",
    "unicorn/filename-case": [
      "warn",
      { cases: { kebabCase: true, pascalCase: true, camelCase: true } },
    ],
  },
});
