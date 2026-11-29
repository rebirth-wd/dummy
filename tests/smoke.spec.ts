import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("home renders with landmarks and design-system styles", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  // @rebirth-wd/design-system tokens reach the page: Subtropic CTA is poinciana #B93A26.
  const cta = page.locator(".ds-button").first();
  await expect(cta).toHaveCSS("background-color", "rgb(185, 58, 38)");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(250, 249, 253)");
});

test("skip link is the first tab stop and becomes visible", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
});

for (const path of ["/", "/404"]) {
  test(`axe: no WCAG 2.2 AA violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(results.violations).toEqual([]);
  });
}

test("reduced motion removes transitions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const dur = await page.locator(".ds-button").first().evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(dur.split(",").every((d) => parseFloat(d) === 0)).toBe(true);
});

test("motion is on without the reduced-motion preference", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const dur = await page.locator(".ds-button").first().evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(dur.split(",").some((d) => parseFloat(d) > 0)).toBe(true);
});
