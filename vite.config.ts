import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  base: "/",
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      manifest: {
        name: "Huerto en peligro",
        short_name: "Huerto",
        lang: "es",
        start_url: "/",
        display: "standalone",
        background_color: "#23572f",
        theme_color: "#23572f",
        icons: [192, 512].map((s) => ({
          src: "/" + s + ".png",
          sizes: s + "x" + s,
          type: "image/png",
        })),
      },
      workbox: {
        globPatterns: ["**/*.{html,js,css,webp,png,woff2,mp3,wav}"],
        cleanupOutdatedCaches: true,
        navigateFallback: "/index.html",
      },
    }),
  ],
});
