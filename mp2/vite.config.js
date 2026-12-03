import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Общий сайт на Vercel: приложение живёт по пути /mp2/
export default defineConfig({
  base: "/mp2/",
  plugins: [react()],
  test: { environment: "node" },
});
