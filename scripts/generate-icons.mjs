/** Génère les icônes PNG de la PWA depuis public/favicon.svg (valeurs de couleur du DS converties en hex) */
import { readFileSync } from "node:fs";

import sharp from "sharp";

const svg = readFileSync(new URL("../public/favicon.svg", import.meta.url));
// Variante maskable : fond plein, pictogramme réduit dans la zone sûre (80 %)
const maskable = Buffer.from(
  svg
    .toString()
    .replace('rx="112"', 'rx="0"')
    .replace("<path", '<g transform="translate(51.2 51.2) scale(0.8)"><path')
    .replace("</svg>", "</g></svg>")
);

const out = (name) => new URL(`../public/${name}`, import.meta.url).pathname;
await sharp(svg).resize(192, 192).png().toFile(out("pwa-192.png"));
await sharp(svg).resize(512, 512).png().toFile(out("pwa-512.png"));
await sharp(svg).resize(180, 180).png().toFile(out("apple-touch-icon.png"));
await sharp(maskable)
  .resize(512, 512)
  .png()
  .toFile(out("pwa-maskable-512.png"));
console.info("Icônes PWA générées");
