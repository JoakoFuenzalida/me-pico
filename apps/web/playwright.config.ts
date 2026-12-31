import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  forbidOnly: Boolean(process.env.CI),
  // The update test swaps dist/sw.js, which every test shares.
  workers: 1,
  use: { baseURL: "http://localhost:4173", trace: "retain-on-failure" },
  projects: [{ name: "android", use: { ...devices["Pixel 7"] } }],
  webServer: { command: "pnpm preview --port 4173 --strictPort", port: 4173 },
});
