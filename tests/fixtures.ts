import { test as base, expect } from "@playwright/test";
import { projectPath, projects, servicePath, services, site, supplyPath } from "./content";

// 1x1 PNG. Unsplash images are stubbed so tests are deterministic and make no external requests.
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

/** Pulse API origin (src/site.config.ts). Never reached from tests: unreachable by default, so pages use the fallback form. */
export const PULSE_API = site.pulseApiBase;

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route("https://images.unsplash.com/**", (route) => route.fulfill({ body: PIXEL, contentType: "image/png" }));
    await page.route(`${PULSE_API}/**`, (route) => route.abort("connectionrefused"));
    await use(page);
  },
});
export { expect };

export const PAGES = [
  "/",
  "/services/",
  ...services.slice(0, 2).map(servicePath),
  "/projects/",
  ...projects.slice(0, 1).map(projectPath),
  "/about/",
  "/faq/",
  "/get-a-quote/",
  "/get-a-quote/thanks/",
  // The supply-only price list, for a client that has products.
  ...(supplyPath ? [supplyPath] : []),
  "/privacy/",
  "/credits/",
];
