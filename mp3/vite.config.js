import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Общий сайт на Vercel: приложение живёт по пути /mp3/
export default defineConfig({
  base: "/mp3/",
  plugins: [react()],
  test: { include: ["src/**/*.test.js"], clearMocks: true },
});
