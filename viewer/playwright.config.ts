import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  timeout: 35000,
  workers: 1,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:7631/",
    browserName: "chromium",
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
    launchOptions: {
      args: ["--disable-gpu", "--disable-background-networking"],
    },
  },
  webServer: {
    command: "node tests/serve.mjs",
    url: "http://127.0.0.1:7631/",
    reuseExistingServer: false,
  },
  outputDir: "../state/test-results",
});
