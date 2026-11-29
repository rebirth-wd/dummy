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
  webServer: { command: "npm run build && npm run preview -- --port 4321 --ignore-lock", url: "http://localhost:4321", reuseExistingServer: !process.env.CI, timeout: 120_000 },
});
