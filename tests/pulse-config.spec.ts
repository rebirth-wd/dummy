import { pulseConfig } from "../src/content/pulse.config";
import { bannerText, pulseData } from "../src/lib/pulse-data";
import { site } from "./content";
import { expect, test } from "./fixtures";

// What the site tells Pulse about itself, and the Pulse content it was built with (pulse-app D67).
test.skip(!site.pulseSiteKey, "Pulse is off for this site (no site key), so it publishes no config");

test("the site publishes its Pulse config as written in src/content", async ({ request }) => {
  const res = await request.get("/pulse.config.json");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("json");
  expect(await res.json()).toEqual(JSON.parse(JSON.stringify(pulseConfig)));
});

test("the site publishes the Pulse content this build used", async ({ request }) => {
  const res = await request.get("/pulse-data.json");
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual(JSON.parse(JSON.stringify(pulseData)));
});

test("the banner shows exactly when the owner has written one", async ({ page }) => {
  await page.goto("/");
  const banner = page.locator("[data-site-banner]");
  const text = bannerText(pulseData);
  if (text) await expect(banner).toHaveText(text);
  else await expect(banner).toHaveCount(0);
});
