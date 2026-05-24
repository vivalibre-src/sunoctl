import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/automation",
  use: {
    browserName: "chromium"
  },
  webServer: {
    command: "node tests/fixtures/server.mjs",
    url: "http://127.0.0.1:4173/library.html",
    reuseExistingServer: !process.env.CI
  }
});
