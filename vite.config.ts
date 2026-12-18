/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import svgr from "vite-plugin-svgr";

import pkg from "./package.json" with { type: "json" };

/** Chemin de publication : "/" en local, "/GolfSim/" sur GitHub Pages (variable BASE_PATH du workflow) */
const base = process.env.BASE_PATH ?? "/";

export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    svgr({
      svgrOptions: {
        titleProp: true,
        icon: "1.5em",
        svgoConfig: {
          plugins: [{ name: "convertColors", params: { currentColor: true } }],
        },
      },
      include: "**/assets/icons/**/*.svg?react",
    }),
    VitePWA({
      registerType: "prompt",
      includeAssets: ["favicon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "SimGolf, compagnon de golf",
        short_name: "SimGolf",
        description: "Distances GPS, carte de score et analyse de swing.",
        lang: "fr",
        start_url: base,
        scope: base,
        display: "standalone",
        orientation: "any",
        // Couleurs du manifeste : valeurs du DS (rythm-grey-00 et watery-green-90), le manifeste ne lit pas les variables CSS
        background_color: "#ffffff",
        theme_color: "#084d61",
        icons: [
          { src: "pwa-192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512.png", sizes: "512x512", type: "image/png" },
          { src: "pwa-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        navigateFallback: `${base}index.html`,
        // Photos aériennes IGN : servies depuis le cache, remplies au téléchargement d'un golf (F04 RG3)
        runtimeCaching: [
          // Moteur et modèle d'analyse de swing (24 Mo) : chargés à la première analyse, puis disponibles hors ligne
          {
            urlPattern: ({ url }) =>
              url.origin === self.location.origin &&
              (url.pathname.startsWith(`${base}models/`) || url.pathname.endsWith(".wasm")),
            handler: "CacheFirst",
            options: {
              cacheName: "swing-model",
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: ({ url }) => url.origin === "https://data.geopf.fr" && url.pathname === "/wmts",
            handler: "CacheFirst",
            options: {
              cacheName: "ign-ortho",
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 20_000 },
            },
          },
        ],
      },
    }),
  ],
  css: {
    modules: {
      generateScopedName: "[folder]_[local]_[hash:base64:4]",
    },
  },
  test: {
    environment: "happy-dom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
    css: { modules: { classNameStrategy: "non-scoped" } },
    // Le DS importe ses CSS depuis le JS : il doit passer par Vite
    server: { deps: { inline: ["@frontguys/ds"] } },
  },
});
