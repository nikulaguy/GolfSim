/**
 * Génère src/styles/themes.css à partir des tokens du DS Frontguys.
 * Le DS n'expose les thèmes clair et sombre que via prefers-color-scheme :
 * ce script les rend forçables par [data-theme] sans dupliquer de valeur.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const tokensPath = require.resolve("@frontguys/ds/tokens.css");
const source = readFileSync(tokensPath, "utf-8");

const SCHEME_BLOCK =
  /@media \(prefers-color-scheme:(?<scheme>light|dark)\)\{:root\{(?<body>[^}]*)\}\}/gu;
const blocks = {};
for (const { groups } of source.matchAll(SCHEME_BLOCK)) {
  const { scheme, body } = groups;
  if (body.includes("--semantic-")) {
    blocks[scheme] = body;
  }
}
if (!(blocks.light && blocks.dark)) {
  throw new Error("Blocs clair et sombre introuvables dans tokens.css du DS");
}

const declarations = (body) =>
  body
    .split(";")
    .filter((d) => d.startsWith("--semantic-") || d.startsWith("color-scheme"))
    .map((d) => `  ${d};`)
    .join("\n");

const css = `/* Fichier généré par scripts/build-themes.mjs : ne pas modifier. */

:root[data-theme="light"],
:root[data-theme="sun"] {
${declarations(blocks.light)}
}

:root[data-theme="dark"] {
${declarations(blocks.dark)}
}

/* Plein soleil : contrastes renforcés, uniquement via les tokens core du DS */
:root[data-theme="sun"] {
  --semantic-foreground-default: var(--core-rythm-grey-90);
  --semantic-foreground-subtle: var(--core-rythm-grey-80);
  --semantic-border-default: var(--core-rythm-grey-80);
  --semantic-border-subtle: var(--core-rythm-grey-70);
  /* Tailles agrandies (F15) : les tokens de texte du DS sont en rem et suivent la police racine */
  font-size: 112.5%;
}
`;

writeFileSync(new URL("../src/styles/themes.css", import.meta.url), css);
console.info("src/styles/themes.css généré");
