import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // "prompt": the user decides when to reload, never in the middle of a form.
      registerType: "prompt",
      manifest: {
        id: "/",
        name: "Me Picó",
        short_name: "Me Picó",
        description: "Bitácora de pesca recreativa que funciona sin señal.",
        lang: "es-CL",
        display: "standalone",
        theme_color: "#0b3c49",
        background_color: "#0b3c49",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,mjs,css,html,svg,png,woff2}"],
        // The first visit already works offline, without reopening the app: the
        // map is a separate file, asked for later.
        clientsClaim: true,
      },
    }),
  ],
});
