import { expect, test } from "./fixtures";

// The /api/contact Worker is not running under astro preview: every test mocks it, so nothing is emailed.

test("quick-start chip preselects the project and shows a ballpark range", async ({ page }) => {
  await page.goto("/");
  await page.locator(".quick-start").getByRole("link", { name: "Bathroom" }).click();
  await expect(page).toHaveURL(/\/get-a-price\/\?project=bathroom$/);
  await expect(page.getByRole("radio", { name: "Bathroom", exact: true })).toBeChecked();
  await expect(page.locator("[data-estimate]")).toContainText("Ballpark for a bathroom: $32k to $65k");
  await page.getByText("Kitchen + bathroom").click();
  await expect(page.locator("[data-estimate]")).toContainText("$77k to $185k");
});

test("shows inline errors, focuses the first invalid field, and sends nothing", async ({ page }) => {
  let called = false;
  await page.route("**/api/contact", (r) => ((called = true), r.abort()));
  await page.goto("/get-a-price/");
  await page.getByRole("button", { name: "Send my enquiry" }).click();
  await expect(page.locator("[data-form-error]")).toHaveText("Please fix 4 things before sending.");
  await expect(page.getByRole("radio", { name: "Kitchen", exact: true })).toBeFocused();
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
  await page.getByText("Ensuite", { exact: true }).click();
  await page.getByLabel("Budget").selectOption("$30k to $50k");
  await page.getByLabel("Suburb", { exact: true }).fill("New Farm");
  await page.getByLabel("Your name *").fill("Sam Test");
  await page.getByLabel("Email *").fill("sam@example.com");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Send my enquiry" }).click();
  await expect(page).toHaveURL(/\/get-a-price\/thanks\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thanks, we have your enquiry");
  expect(body).toContain('name="project"\r\n\r\nensuite');
  expect(body).toContain('name="consent"\r\n\r\nyes');
  expect(body).toContain('name="company_website"\r\n\r\n\r\n');
});

test("shows a retry message when the server fails", async ({ page }) => {
  await page.route("**/api/contact", (r) => r.fulfill({ status: 502, json: { ok: false, error: "x" } }));
  await page.goto("/get-a-price/?project=kitchen");
  await page.getByLabel("Your name *").fill("Sam Test");
  await page.getByLabel("Email *").fill("sam@example.com");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Send my enquiry" }).click();
  await expect(page.locator("[data-form-error]")).toContainText("did not send");
  await expect(page.locator("[data-form-error]")).toBeFocused();
  await expect(page.getByRole("button", { name: "Send my enquiry" })).toBeEnabled();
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
    await page.getByRole("button", { name: "Send my enquiry" }).click();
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
    await page.getByText("Kitchen", { exact: true }).click();
    await page.getByLabel("Your name *").fill("Sam Test");
    await page.getByLabel("Email *").fill("sam@example.com");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Send my enquiry" }).click();
    await expect(page).toHaveURL(/\/get-a-price\/thanks\/$/);
    expect(method).toBe("POST");
  });
});
