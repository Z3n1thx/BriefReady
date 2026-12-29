import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.e2e.ts",
  timeout: 22000,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:4260",
    channel: "chrome",
    actionTimeout: 5000,
  },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4260 --strictPort",
    url: "http://127.0.0.1:4260",
    reuseExistingServer: false,
  },
});
