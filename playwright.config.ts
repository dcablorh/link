import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  workers: 1,
  use: {
    baseURL: process.env.SOTTOLINK_E2E_URL ?? "http://localhost:3000",
    channel: process.env.SOTTOLINK_E2E_CHANNEL,
    screenshot: "only-on-failure",
  },
});
