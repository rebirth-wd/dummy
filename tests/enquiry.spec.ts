import type { Page } from "@playwright/test";
import { dollars, enquiryOptions, pages, products, projectOption, quotePath, rx, services, supplyPath, thanksPath } from "./content";
import { expect, test } from "./fixtures";

const copy = pages.quote;
const options = enquiryOptions.projects;
/** A service that the enquiry form offers as a project. */
const service = services.find((s) => projectOption(s.category))!;
const option = projectOption(service.category)!;
/** Picks a project. The radio itself sits under its styled label, so click the label, as a person does. */
const choose = (page: Page, label: string) => page.locator("label.ds-choice").filter({ has: page.getByText(label, { exact: true }) }).click();

/** Questions this client made compulsory (options.ts `required`) and can actually ask, answered as a customer would. */
const budgets = enquiryOptions.budgets;
const required = enquiryOptions.required.filter((f) => f !== "budget" || budgets.length > 0);
async function answerCompulsory(page: Page) {
  if (required.includes("budget")) await page.getByLabel("Budget").selectOption(budgets[0]!);
  if (required.includes("timing")) await page.getByLabel("When would you like to start?").selectOption(enquiryOptions.timings[0]!);
  if (required.includes("suburb")) await page.locator("#suburb").fill("Sampleton");
  if (required.includes("phone")) await page.getByLabel("Phone").fill("0400 000 000");
  // The business's own questions that every project must answer (options.ts `questions`, pulse-app D69).
  for (const q of questions.filter((q) => q.required && !q.projects?.length)) await page.locator(`#q_${q.id}`).selectOption(q.options[0]!);
}
/** The business's own questions the plain form asks (pulse-app D69). */
const questions = enquiryOptions.questions;
/** Both pages carry the one enquiry form. There is no other contact form on the site. */
const FORM_PAGES = ["/", quotePath];
const thanks = new RegExp(`${rx(thanksPath)}$`);

// The /api/contact Worker is not running under astro preview: every test mocks it, so nothing is emailed.
// The Pulse API is unreachable in these tests (fixtures.ts), which is exactly when a visitor sees this form:
// a link that would open the enquiry window goes to the page with the form instead.

test("quick-start chip goes to Get a quote with the project chosen", async ({ page }) => {
  await page.goto("/");
  await page.locator(".quick-start").getByRole("link", { name: option.label, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${rx(quotePath)}\\?project=${option.value}$`));
  await expect(page.getByRole("radio", { name: option.label, exact: true })).toBeChecked();
});

test("the form asks about the job and never asks the customer to name a price", async ({ page }) => {
  test.skip(budgets.length > 0, "this client chose to ask for a budget (options.ts `budgets`)");
  for (const path of FORM_PAGES) {
    await page.goto(path);
    await expect(page.locator("pulse-enquiry#enquiry form")).toBeVisible();
    await expect(page.locator("#budget")).toHaveCount(0);
    await expect(page.locator("pulse-enquiry#enquiry form")).not.toContainText(/budget|ballpark|price range/i);
  }
});

test("shows inline errors, focuses the first invalid field, and sends nothing", async ({ page }) => {
  let called = false;
  await page.route("**/api/contact", (r) => ((called = true), r.abort()));
  await page.goto(quotePath);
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
    await route.fulfill({ json: { ok: true, redirect: thanksPath } });
  });
  await page.goto(quotePath);
  await choose(page, option.label);
  await answerCompulsory(page);
  if (budgets.length) await page.getByLabel("Budget").selectOption(budgets[0]!);
  await page.locator("#suburb").fill("New Farm");
  await page.getByLabel("Your name *").fill("Sam Test");
  await page.getByLabel("Email *").fill("sam@example.com");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: copy.submit }).click();
  await expect(page).toHaveURL(thanks);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(copy.success.heading);
  // The tracker is told this is a quote request, not an order.
  expect(body).toContain('name="kind"\r\n\r\nquote');
  expect(body).toContain(`name="project"\r\n\r\n${option.value}`);
  if (budgets.length) expect(body).toContain(`name="budget"\r\n\r\n${budgets[0]}`);
  else expect(body).not.toContain('name="budget"');
  expect(body).toContain('name="consent"\r\n\r\nyes');
  expect(body).toContain('name="company_website"\r\n\r\n\r\n');
});

test("shows a retry message when the server fails", async ({ page }) => {
  await page.route("**/api/contact", (r) => r.fulfill({ status: 502, json: { ok: false, error: "x" } }));
  await page.goto(`${quotePath}?project=${option.value}`);
  await answerCompulsory(page);
  await page.getByLabel("Your name *").fill("Sam Test");
  await page.getByLabel("Email *").fill("sam@example.com");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: copy.submit }).click();
  await expect(page.locator("[data-form-error]")).toHaveText(copy.error);
  await expect(page.locator("[data-form-error]")).toBeFocused();
  await expect(page.getByRole("button", { name: copy.submit })).toBeEnabled();
});

for (const path of [...FORM_PAGES, ...(supplyPath ? [supplyPath] : [])]) {
  test(`${path} has the one enquiry form, with Privacy Act consent wording and a privacy policy link`, async ({ page }) => {
    await page.goto(path);
    // One form on the page, inside the Pulse mount point: no second, plain contact form beside it.
    await expect(page.locator("main form")).toHaveCount(1);
    await expect(page.locator("pulse-enquiry#enquiry form")).toHaveCount(1);
    const consent = page.locator("#consent-text");
    await expect(consent).toContainText("privacy policy");
    await expect(consent.getByRole("link", { name: /privacy policy/i })).toHaveAttribute("href", "/privacy/");
    // An order is not asked when the job starts; suburb and phone are asked of both.
    const asked = path === supplyPath ? required.filter((f) => f === "suburb" || f === "phone") : required;
    for (const field of asked) await expect(page.locator(`#${field}`)).toHaveAttribute("required", "");
  });
}

test("the form asks the business's own questions, each a choice from its list, and sends the answer", async ({ page }) => {
  test.skip(questions.length === 0, "this client added no questions of its own (options.ts `questions`)");
  let body = "";
  await page.route("**/api/contact", async (route) => {
    body = route.request().postData() ?? "";
    await route.fulfill({ json: { ok: true, redirect: thanksPath } });
  });
  await page.goto(quotePath);
  for (const q of questions) {
    const select = page.getByLabel(q.label);
    await expect(select).toHaveJSProperty("tagName", "SELECT");
    await expect(select.locator("option:not([value=''])")).toHaveText([...q.options]);
  }
  // One the chosen project is asked about: its answer goes with the enquiry under the question's own name.
  const q = questions.find((x) => !x.projects?.length || x.projects.includes(option.value));
  await choose(page, option.label);
  await answerCompulsory(page);
  if (q) await page.locator(`#q_${q.id}`).selectOption(q.options.at(-1)!);
  await page.getByLabel("Your name *").fill("Sam Test");
  await page.getByLabel("Email *").fill("sam@example.com");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: copy.submit }).click();
  await expect(page).toHaveURL(thanks);
  if (q) expect(body).toContain(`name="q_${q.id}"\r\n\r\n${q.options.at(-1)}`);
});

test("a compulsory question left empty is refused in the browser and nothing is sent", async ({ page }) => {
  test.skip(required.length === 0, "this client made no extra question compulsory");
  let called = false;
  await page.route("**/api/contact", (r) => ((called = true), r.abort()));
  await page.goto(quotePath);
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

test("the home page form sends like the one on Get a quote", async ({ page }) => {
  let body = "";
  await page.route("**/api/contact", async (route) => {
    body = route.request().postData() ?? "";
    await route.fulfill({ json: { ok: true, redirect: thanksPath } });
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: pages.home.enquiry.heading })).toBeVisible();
  await choose(page, option.label);
  await answerCompulsory(page);
  await page.getByLabel("Your name *").fill("Sam Test");
  await page.getByLabel("Email *").fill("sam@example.com");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: copy.submit }).click();
  await expect(page).toHaveURL(thanks);
  expect(body).toContain(`name="project"\r\n\r\n${option.value}`);
  // The tracker is told which page the enquiry came from.
  expect(body).toContain('name="page"\r\n\r\n/\r\n');
});

test.describe("supply only: fixed prices and an order form", () => {
  test.skip(!supplyPath, "this client sells nothing supply-only (src/content/products.ts is empty)");
  const product = products[0]!;
  const order = pages.supply.form;

  test("the price list shows every product with its listed price, and is in the menu", async ({ page, isMobile }) => {
    await page.goto(supplyPath!);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(pages.supply.heading);
    for (const p of products) {
      const card = page.locator(`#${p.id}`);
      await expect(card.getByRole("heading", { level: 2 })).toHaveText(p.name);
      await expect(card.locator(".price-card__price")).toContainText(dollars(p.price));
    }
    await expect(page.locator(".price-note")).toHaveText(pages.supply.note);
    if (!isMobile) await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: pages.supply.navLabel })).toHaveAttribute("aria-current", "page");
  });

  test("Order this picks the item in the order form, which sends an order and no project, budget or start date", async ({ page }) => {
    let body = "";
    await page.route("**/api/contact", async (route) => {
      body = route.request().postData() ?? "";
      await route.fulfill({ json: { ok: true, redirect: thanksPath } });
    });
    await page.goto(supplyPath!);
    await page.locator(`#${product.id}`).getByRole("link", { name: new RegExp(`^${rx(pages.supply.order)}`) }).click();
    await expect(page).toHaveURL(new RegExp(`${rx(supplyPath!)}\\?item=${product.id}#order$`));
    await expect(page.getByLabel(order.item)).toHaveValue(product.id);
    await expect(page.locator("#budget, #timing, input[name=project]")).toHaveCount(0);
    // Nothing chosen is refused in the browser.
    await page.getByLabel(order.item).selectOption("");
    await page.getByRole("button", { name: order.submit }).click();
    await expect(page.locator("#item-error")).toHaveText("Choose what you would like to order.");
    expect(body).toBe("");
    await page.getByLabel(order.item).selectOption(product.id);
    if (required.includes("suburb")) await page.locator("#suburb").fill("Sampleton");
    if (required.includes("phone")) await page.getByLabel("Phone").fill("0400 000 000");
    await page.getByLabel("Your name *").fill("Sam Test");
    await page.getByLabel("Email *").fill("sam@example.com");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: order.submit }).click();
    await expect(page).toHaveURL(thanks);
    expect(body).toContain('name="kind"\r\n\r\nsupply');
    expect(body).toContain(`name="item"\r\n\r\n${product.id}`);
    expect(body).not.toContain('name="project"');
    expect(body).not.toContain('name="timing"');
  });

  test("the home page and Get a quote both offer the two ways in", async ({ page }) => {
    for (const path of FORM_PAGES) {
      await page.goto(path);
      const paths = page.locator("section", { has: page.getByRole("heading", { name: pages.paths.heading }) });
      await expect(paths.getByRole("link", { name: pages.paths.quote.cta })).toBeVisible();
      await paths.getByRole("link", { name: pages.paths.supply.cta }).click();
      await expect(page).toHaveURL(new RegExp(`${rx(supplyPath!)}$`));
    }
  });
});

test("the old Get a price address is redirected to Get a quote", async () => {
  // Cloudflare applies dist/_redirects; astro preview does not, so the file itself is checked.
  const { readFileSync } = await import("node:fs");
  const lines = readFileSync("dist/_redirects", "utf8").split("\n");
  expect(lines).toContain(`/get-a-price ${quotePath} 301`);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("native validation blocks an empty submit", async ({ page }) => {
    await page.goto(quotePath);
    await page.getByRole("button", { name: copy.submit }).click();
    await expect(page).toHaveURL(new RegExp(`${rx(quotePath)}$`));
    expect(await page.getByLabel("Your name *").evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);
  });

  test("posts the plain form to /api/contact and follows the redirect", async ({ page }) => {
    let method = "";
    await page.route("**/api/contact", async (route) => {
      method = route.request().method();
      await route.fulfill({ status: 303, headers: { location: thanksPath } });
    });
    await page.goto(quotePath);
    await choose(page, option.label);
    await answerCompulsory(page);
    await page.getByLabel("Your name *").fill("Sam Test");
    await page.getByLabel("Email *").fill("sam@example.com");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: copy.submit }).click();
    await expect(page).toHaveURL(thanks);
    expect(method).toBe("POST");
  });

  test("every button that opens the enquiry window is a plain link to a page with the form", async ({ page, isMobile }) => {
    await page.goto("/");
    const openers = page.locator("[data-pulse-open]");
    expect(await openers.count()).toBeGreaterThan(2);
    for (const href of await openers.evaluateAll((els) => els.map((el) => el.getAttribute("href") ?? ""))) expect(href.startsWith(quotePath), href).toBe(true);
    // The header button on a desktop, the dock's on a phone.
    await (isMobile ? page.getByRole("navigation", { name: "Quick actions" }) : page.getByRole("banner")).getByRole("link", { name: pages.cta.primary }).click();
    await expect(page).toHaveURL(new RegExp(`${rx(quotePath)}$`));
    await expect(page.locator("pulse-enquiry#enquiry form")).toBeVisible();
  });
});
