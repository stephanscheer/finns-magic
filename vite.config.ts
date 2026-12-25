import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./",
  build: {
    rolldownOptions: {
      input: {
        spiel: fileURLToPath(new URL("./index.html", import.meta.url)),
        eltern: fileURLToPath(new URL("./eltern.html", import.meta.url)),
      },
    },
  },
  server: { host: true },
  preview: { host: true },
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: null,
      // Icons erfasst schon `globPatterns` – sonst stünden sie doppelt im Offline-Speicher
      includeManifestIcons: false,
      manifest: {
        name: "Finns Magic",
        short_name: "Finns Magic",
        description: "Dungeon-Abenteuer mit vier Helden – Rundenkampf, Zauber, Schätze",
        lang: "de",
        start_url: "./",
        scope: "./",
        display: "fullscreen",
        orientation: "any",
        background_color: "#0e0c0a",
        theme_color: "#0e0c0a",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,webp,png,woff2,txt,json,opus}"],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  test: {
    include: ["tests/**/*.test.ts"],
  },
});
