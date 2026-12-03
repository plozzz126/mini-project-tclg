import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.e2e.js",
  use: {
    baseURL: process.env.E2E_BASE_URL || "http://127.0.0.1:4173",
    browserName: "chromium",
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
      : {},
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run preview -- --port 4173 --base /", // e2e открывают "/", а на сайте приложение живёт в /mp2/
        url: "http://127.0.0.1:4173",
        reuseExistingServer: !process.env.CI,
      },
});
