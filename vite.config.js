import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// The PWA plugin caches the whole app (code, fonts, icons) so it opens without internet.
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/icon-192.png", "icons/icon-512.png", "Scouting_Phrase_Bank.pdf"],
      workbox: {
        globPatterns: ["**/*.{js,css,html,woff2,png,svg,ico}"],
        navigateFallback: "/index.html",
        // Supabase calls always go to the network; the app keeps its own offline copy of your data.
        navigateFallbackDenylist: [/^\/functions\//],
      },
      manifest: {
        name: "elscouting",
        short_name: "elscouting",
        description: "Personal football scouting: rate players 1-5, track averages, write reports.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#0e0f2c",
        theme_color: "#0e0f2c",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any maskable" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
        ],
      },
    }),
  ],
});
