import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  timeout: 60000,
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4195 --strictPort",
    url: "http://127.0.0.1:4195",
    reuseExistingServer: true,
  },
  use: {
    baseURL: "http://127.0.0.1:4195",
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
});
