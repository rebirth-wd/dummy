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

/** Questions this client made compulsory (options.ts `required`), answered as a customer would. */
const required = enquiryOptions.required;
async function answerCompulsory(page: Page) {
  if (required.includes("budget")) await page.getByLabel("Budget").selectOption(enquiryOptions.budgets[1]!);
  if (required.includes("timing")) await page.getByLabel("When would you like to start?").selectOption(enquiryOptions.timings[0]!);
  if (required.includes("suburb")) await page.locator("#suburb").fill("Sampleton");
  if (required.includes("phone")) await page.getByLabel("Phone").fill("0400 000 000");
}
/** Both pages carry the one enquiry form. There is no other contact form on the site. */
const FORM_PAGES = ["/", "/get-a-price/"];

// The /api/contact Worker is not running under astro preview: every test mocks it, so nothing is emailed.
// The Pulse API is unreachable in these tests (fixtures.ts), which is exactly when a visitor sees this form.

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
  // Project, name, email and consent, plus whatever this client made compulsory.
  await expect(page.locator("[data-form-error]")).toHaveText(`Please fix ${4 + required.length} things before sending.`);
  for (const field of required) await expect(page.locator(`#${field}-error`)).not.toBeEmpty();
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
  await answerCompulsory(page);
  await page.getByLabel("Budget").selectOption(enquiryOptions.budgets[1]!);
  await page.locator("#suburb").fill("New Farm");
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
  await answerCompulsory(page);
  await page.getByLabel("Your name *").fill("Sam Test");
  await page.getByLabel("Email *").fill("sam@example.com");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: copy.submit }).click();
  await expect(page.locator("[data-form-error]")).toHaveText(copy.error);
  await expect(page.locator("[data-form-error]")).toBeFocused();
  await expect(page.getByRole("button", { name: copy.submit })).toBeEnabled();
});

for (const path of FORM_PAGES) {
  test(`${path} has the one enquiry form, with Privacy Act consent wording and a privacy policy link`, async ({ page }) => {
    await page.goto(path);
    // One form on the page, inside the Pulse mount point: no second, plain contact form beside it.
    await expect(page.locator("main form")).toHaveCount(1);
    await expect(page.locator("pulse-enquiry#enquiry form")).toHaveCount(1);
    const consent = page.locator("#consent-text");
    await expect(consent).toContainText("privacy policy");
    await expect(consent.getByRole("link", { name: /privacy policy/i })).toHaveAttribute("href", "/privacy/");
    for (const field of required) await expect(page.locator(`#${field}`)).toHaveAttribute("required", "");
  });
}

test("a compulsory question left empty is refused in the browser and nothing is sent", async ({ page }) => {
  test.skip(required.length === 0, "this client made no extra question compulsory");
  let called = false;
  await page.route("**/api/contact", (r) => ((called = true), r.abort()));
  await page.goto("/get-a-price/");
  await choose(page, option.label);
  await page.getByLabel("Your name *").fill("Sam Test");
  await page.getByLabel("Email *").fill("sam@example.com");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: copy.submit }).click();
  await expect(page.locator("[data-form-error]")).toHaveText(`Please fix ${required.length === 1 ? "1 thing" : `${required.length} things`} before sending.`);
  await expect(page.locator(`#${required[0]}`)).toBeFocused();
  await expect(page.locator(`#${required[0]}`)).toHaveAttribute("aria-invalid", "true");
  expect(called).toBe(false);
});

test("the home page form sends like the one on Get a price", async ({ page }) => {
  let body = "";
  await page.route("**/api/contact", async (route) => {
    body = route.request().postData() ?? "";
    await route.fulfill({ json: { ok: true, redirect: "/get-a-price/thanks/" } });
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: pages.home.enquiry.heading })).toBeVisible();
  await choose(page, option.label);
  await expect(page.locator("[data-estimate]")).toHaveText(estimateFor(option)!);
  await answerCompulsory(page);
  await page.getByLabel("Your name *").fill("Sam Test");
  await page.getByLabel("Email *").fill("sam@example.com");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: copy.submit }).click();
  await expect(page).toHaveURL(/\/get-a-price\/thanks\/$/);
  expect(body).toContain(`name="project"\r\n\r\n${option.value}`);
  // The tracker is told which page the enquiry came from.
  expect(body).toContain('name="page"\r\n\r\n/\r\n');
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
    await answerCompulsory(page);
    await page.getByLabel("Your name *").fill("Sam Test");
    await page.getByLabel("Email *").fill("sam@example.com");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: copy.submit }).click();
    await expect(page).toHaveURL(/\/get-a-price\/thanks\/$/);
    expect(method).toBe("POST");
  });
});
