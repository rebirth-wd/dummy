import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, PULSE_API, test } from "./fixtures";

// The Pulse API is mocked here: no choice is logged anywhere real.

const cors = { "access-control-allow-origin": "*" };

async function mockConsent(page: Page, enabled: boolean) {
  const logged: Record<string, unknown>[] = [];
  await page.route(`${PULSE_API}/v1/consent/config?key=pk_calder_vale_demo`, (r) =>
    r.fulfill({ json: { enabled, siteName: "Calder + Vale", privacyUrl: "http://localhost:4321/privacy/", version: 1 }, headers: cors }),
  );
  await page.route(`${PULSE_API}/v1/consent`, async (r) => {
    logged.push(JSON.parse(r.request().postData() ?? "{}"));
    await r.fulfill({ status: 201, json: { ok: true }, headers: cors });
  });
  return logged;
}

const banner = (page: Page) => page.locator("pulse-consent");
const footerLink = (page: Page) => page.getByRole("contentinfo").getByRole("link", { name: "Privacy choices" });

test("no banner and no footer link while Pulse has the banner switched off, or cannot be reached", async ({ page }) => {
  await page.goto("/");
  await expect(banner(page)).not.toHaveAttribute("open", /.*/);
  await expect(footerLink(page)).toBeHidden();

  await mockConsent(page, false);
  await page.goto("/about/");
  await expect(banner(page)).not.toHaveAttribute("open", /.*/);
  await expect(footerLink(page)).toBeHidden();
});

test("with the banner switched on: it asks once, logs the choice, and the footer link reopens it", async ({ page }) => {
  const logged = await mockConsent(page, true);
  await page.goto("/");
  await expect(banner(page)).toHaveAttribute("open", /.*/);
  await expect(banner(page).getByRole("button")).toHaveText(["Necessary only", "Save my choices", "Accept both"]);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(axe.violations).toEqual([]);

  await banner(page).getByRole("button", { name: "Necessary only" }).click();
  await expect(banner(page)).not.toHaveAttribute("open", /.*/);
  await expect.poll(() => logged.length).toBe(1);

  await page.goto("/about/");
  await expect(banner(page)).not.toHaveAttribute("open", /.*/);
  await footerLink(page).click();
  await expect(banner(page)).toHaveAttribute("open", /.*/);
});
