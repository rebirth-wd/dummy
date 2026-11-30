import type { Page } from "@playwright/test";
import { enquiryOptions, estimateFor, pages, projectOption, services } from "./content";
import { expect, test } from "./fixtures";

const copy = pages.getAPrice;
const options = enquiryOptions.projects;
/** A service that the enquiry form offers as a project, so its price range is the ballpark. */
const service = services.find((s) => projectOption(s.category))!;
const option = projectOption(service.category)!;
/** Picks a project. The radio itself sits under its styled label, so click the label, as a person does. */
const choose = (page: Page, label: string) => page.locator("label.ds-choice").filter({ has: page.getByText(label, { exact: true }) }).click();

// The /api/contact Worker is not running under astro preview: every test mocks it, so nothing is emailed.

test("quick-start chip preselects the project and shows a ballpark range", async ({ page }) => {
  await page.goto("/");
  await page.locator(".quick-start").getByRole("link", { name: option.label, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/get-a-price/\\?project=${option.value}$`));
  await expect(page.getByRole("radio", { name: option.label, exact: true })).toBeChecked();
  await expect(page.locator("[data-estimate]")).toHaveText(estimateFor(option)!);
  // An option that adds several services together (options.ts `sumOf`) shows the summed range.
  const combo = options.find((o) => o.sumOf && estimateFor(o));
  if (combo) {
    await choose(page, combo.label);
    await expect(page.locator("[data-estimate]")).toHaveText(estimateFor(combo)!);
  }
  // An option with no matching service shows no ballpark.
  const plain = options.find((o) => !estimateFor(o));
  if (plain) {
    await choose(page, plain.label);
    await expect(page.locator("[data-estimate]")).toBeHidden();
  }
});

test("shows inline errors, focuses the first invalid field, and sends nothing", async ({ page }) => {
  let called = false;
  await page.route("**/api/contact", (r) => ((called = true), r.abort()));
  await page.goto("/get-a-price/");
  await page.getByRole("button", { name: copy.submit }).click();
  await expect(page.locator("[data-form-error]")).toHaveText("Please fix 4 things before sending.");
  await expect(page.getByRole("radio", { name: options[0]!.label, exact: true })).toBeFocused();
  await expect(page.locator("#email-error")).toHaveText(/Enter an email address/);
  await expect(page.getByLabel("Email *")).toHaveAttribute("aria-invalid", "true");
  expect(called).toBe(false);
});

test("submits with JS and lands on the thanks page", async ({ page }) => {
  let body = "";
  await page.route("**/api/contact", async (route) => {
    body = route.request().postData() ?? "";
    expect(route.request().headers().accept).toContain("application/json");
    await route.fulfill({ json: { ok: true, redirect: "/get-a-price/thanks/" } });
  });
  await page.goto("/get-a-price/");
  await choose(page, option.label);
  await page.getByLabel("Budget").selectOption(enquiryOptions.budgets[1]!);
  await page.getByLabel("Suburb", { exact: true }).fill("New Farm");
  await page.getByLabel("Your name *").fill("Sam Test");
  await page.getByLabel("Email *").fill("sam@example.com");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: copy.submit }).click();
  await expect(page).toHaveURL(/\/get-a-price\/thanks\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(copy.success.heading);
  expect(body).toContain(`name="project"\r\n\r\n${option.value}`);
  expect(body).toContain(`name="budget"\r\n\r\n${enquiryOptions.budgets[1]}`);
  expect(body).toContain('name="consent"\r\n\r\nyes');
  expect(body).toContain('name="company_website"\r\n\r\n\r\n');
});

test("shows a retry message when the server fails", async ({ page }) => {
  await page.route("**/api/contact", (r) => r.fulfill({ status: 502, json: { ok: false, error: "x" } }));
  await page.goto(`/get-a-price/?project=${option.value}`);
  await page.getByLabel("Your name *").fill("Sam Test");
  await page.getByLabel("Email *").fill("sam@example.com");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: copy.submit }).click();
  await expect(page.locator("[data-form-error]")).toHaveText(copy.error);
  await expect(page.locator("[data-form-error]")).toBeFocused();
  await expect(page.getByRole("button", { name: copy.submit })).toBeEnabled();
});

test("has Privacy Act consent wording and a privacy policy link", async ({ page }) => {
  await page.goto("/get-a-price/");
  const consent = page.locator("#consent-text");
  await expect(consent).toContainText("privacy policy");
  await expect(consent.getByRole("link", { name: /privacy policy/i })).toHaveAttribute("href", "/privacy/");
  await expect(page.locator("pulse-enquiry#enquiry form")).toHaveCount(1);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("native validation blocks an empty submit", async ({ page }) => {
    await page.goto("/get-a-price/");
    await page.getByRole("button", { name: copy.submit }).click();
    await expect(page).toHaveURL(/\/get-a-price\/$/);
    expect(await page.getByLabel("Your name *").evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);
  });

  test("posts the plain form to /api/contact and follows the redirect", async ({ page }) => {
    let method = "";
    await page.route("**/api/contact", async (route) => {
      method = route.request().method();
      await route.fulfill({ status: 303, headers: { location: "/get-a-price/thanks/" } });
    });
    await page.goto("/get-a-price/");
    await choose(page, option.label);
    await page.getByLabel("Your name *").fill("Sam Test");
    await page.getByLabel("Email *").fill("sam@example.com");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: copy.submit }).click();
    await expect(page).toHaveURL(/\/get-a-price\/thanks\/$/);
    expect(method).toBe("POST");
  });
});
