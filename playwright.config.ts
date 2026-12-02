import { defineConfig, devices } from "@playwright/test";

// D15: localhost only. Cloud threads use the preinstalled Chromium (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers).
// --ignore-lock keeps `astro preview` in the foreground: Astro 7 auto-backgrounds it when it detects an agent.
export default defineConfig({
  testDir: "tests",
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: "http://localhost:4321", trace: "off" },
  testMatch: "**/*.spec.ts",
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    { command: "npm run build && npm run preview -- --port 4321 --ignore-lock", url: "http://localhost:4321", reuseExistingServer: !process.env.CI, timeout: 120_000 },
    // A second copy of the site, built with an owner's content from Pulse (tests/fixtures/pulse-data.json), for
    // the pages that exist only once an owner has published something: tests/owner-content.spec.ts.
    {
      command: "astro build --outDir dist-fixture && astro preview --outDir dist-fixture --port 4322 --ignore-lock",
      env: { PULSE_DATA_FILE: "tests/fixtures/pulse-data.json" },
      url: "http://localhost:4322",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
