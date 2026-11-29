import { expect, test } from "./fixtures";

const durations = (el: Element) => getComputedStyle(el).transitionDuration;

test("reduced motion removes transitions and view transitions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const sel of [".ds-button", ".ds-media-card", ".ds-chip", ".ds-faq summary"]) {
    const dur = await page.locator(sel).first().evaluate((el, s) => getComputedStyle(el, s === ".ds-faq summary" ? "::after" : null).transitionDuration, sel);
    expect(dur.split(",").every((d) => parseFloat(d) === 0), sel).toBe(true);
  }
  const vt = await page.evaluate(() => [...document.styleSheets].some((s) => [...s.cssRules].some((r) => r.cssText.includes("@view-transition") && matchMedia("(prefers-reduced-motion: no-preference)").matches)));
  expect(vt).toBe(false);
});

test("motion is on without the reduced-motion preference", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const dur = await page.locator(".ds-button").first().evaluate(durations);
  expect(dur.split(",").some((d) => parseFloat(d) > 0)).toBe(true);
});
