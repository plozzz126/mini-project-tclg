import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Общий сайт на Vercel: приложение живёт по пути /mp1/
export default defineConfig({
  base: "/mp1/",
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/test/setup.js",
    exclude: ["e2e/**", "node_modules/**"],
  },
});
