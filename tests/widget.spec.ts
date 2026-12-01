import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { pages, servicePath, services, site } from "./content";
import { expect, PULSE_API, test } from "./fixtures";

// The Pulse API is mocked here: no real enquiry is stored and no email is sent.
// The form settings below stand in for what the Pulse dashboard holds; they are test data, not this site's content.
test.skip(!site.pulseSiteKey, "Pulse is off for this site (no site key), so only the site's own form exists");

const visited = servicePath(services[0]!);

const config = {
  siteName: site.businessName,
  privacyUrl: "http://localhost:4321/privacy/",
  consentText: pages.getAPrice.consent,
  turnstileSiteKey: null,
  form: {
    projects: [
      { value: "kitchen", label: "Kitchen", priceMin: 45000, priceMax: 120000 },
      { value: "bathroom", label: "Bathroom", priceMin: 32000, priceMax: 65000 },
      { value: "other", label: "Something else" },
    ],
    budgets: ["Under $30k", "$30k to $50k"],
    timings: ["As soon as possible", "Just planning"],
    // As a business sets it in the dashboard: budget and timing must be answered (pulse-app D63).
    required: ["budget", "timing"],
  },
};

async function mockPulse(page: Page) {
  const sent: Record<string, unknown>[] = [];
  await page.route(`${PULSE_API}/v1/widget/config?key=${site.pulseSiteKey}`, (r) => r.fulfill({ json: config, headers: { "access-control-allow-origin": "*" } }));
  // A reachable Pulse also answers <pulse-consent>. The banner is off for this site, as it is until the operator switches it on.
  await page.route(`${PULSE_API}/v1/consent/config?key=${site.pulseSiteKey}`, (r) =>
    r.fulfill({ json: { enabled: false, siteName: site.businessName, privacyUrl: "http://localhost:4321/privacy/", version: 1 }, headers: { "access-control-allow-origin": "*" } }),
  );
  await page.route(`${PULSE_API}/v1/enquiries`, async (r) => {
    sent.push(JSON.parse(r.request().postData() ?? "{}"));
    await r.fulfill({ status: 201, json: { id: "00000000-0000-4000-8000-000000000001", estimate: { min: 32000, max: 65000 } }, headers: { "access-control-allow-origin": "*" } });
  });
  return sent;
}

const widget = (page: Page) => page.locator("pulse-enquiry");
/** The widget UI inside the shadow root (the hidden fallback form has the same labels). */
const ui = (page: Page) => widget(page).locator(".card");

test("the Pulse widget upgrades Get a price and sends the enquiry with the local journey", async ({ page }) => {
  const sent = await mockPulse(page);
  // With the privacy banner on the page, a visit is only recorded once Pulse has said whether the banner is on.
  // A visitor reads the page for longer than that takes; the test has to wait for it, or the first page is not in the journey.
  const answered = site.pulseConsentBanner ? page.waitForResponse((r) => r.url().startsWith(`${PULSE_API}/v1/consent/config`)) : null;
  await page.goto(visited);
  await answered;
  await page.goto("/get-a-price/");
  await expect(widget(page)).toHaveAttribute("data-state", "widget");
  await expect(page.locator("[data-enquiry-form]")).toBeHidden();
  await widget(page).getByRole("button", { name: "Bathroom" }).click();
  await widget(page).getByRole("button", { name: "$30k to $50k" }).click();
  await widget(page).getByRole("button", { name: "Just planning" }).click();
  await ui(page).getByLabel("Suburb").fill("New Farm");
  await ui(page).getByRole("button", { name: "Next" }).click();
  await expect(ui(page).locator(".estimate")).toContainText("$32,000 to $65,000");
  await ui(page).getByLabel(/Your name/).fill("Sam Test");
  await ui(page).getByLabel(/Email/).fill("sam@example.com");
  await ui(page).getByRole("checkbox").check();
  await ui(page).getByRole("button", { name: "Send my enquiry" }).click();
  await expect(widget(page).getByRole("heading", { name: "Thanks, we have your enquiry" })).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ siteKey: site.pulseSiteKey, project: "bathroom", budget: "$30k to $50k", timing: "Just planning", suburb: "New Farm", consent: true });
  expect((sent[0]!.journey as { pages: { path: string }[] }).pages.map((p) => p.path)).toEqual([visited, "/get-a-price/"]);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});

test("the home page carries the same enquiry form, and it sends from there", async ({ page }) => {
  const sent = await mockPulse(page);
  await page.goto("/");
  // The widget only wakes when the visitor gets near it: until then the page has not called Pulse for it.
  await widget(page).scrollIntoViewIfNeeded();
  await expect(widget(page)).toHaveAttribute("data-state", "widget");
  await expect(page.locator("[data-enquiry-form]")).toBeHidden();
  await widget(page).getByRole("button", { name: "Kitchen" }).click();
  // Compulsory questions offer no way round them.
  await expect(widget(page).getByRole("heading", { level: 2 })).toHaveText(/budget/);
  await expect(widget(page).getByRole("button", { name: "Skip this question" })).toHaveCount(0);
  await widget(page).getByRole("button", { name: "Under $30k" }).click();
  await expect(widget(page).getByRole("button", { name: "Skip this question" })).toHaveCount(0);
  await widget(page).getByRole("button", { name: "As soon as possible" }).click();
  await ui(page).getByRole("button", { name: "Next" }).click(); // suburb is not compulsory here
  await ui(page).getByLabel(/Your name/).fill("Sam Test");
  await ui(page).getByLabel(/Email/).fill("sam@example.com");
  await ui(page).getByRole("checkbox").check();
  await ui(page).getByRole("button", { name: "Send my enquiry" }).click();
  await expect(widget(page).getByRole("heading", { name: "Thanks, we have your enquiry" })).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ siteKey: site.pulseSiteKey, project: "kitchen", budget: "Under $30k", timing: "As soon as possible", page: "/" });
  expect(typeof sent[0]!.elapsedMs).toBe("number");
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});

test("someone selling to the business is given their own door, away from the enquiries", async ({ page }) => {
  const sent = await mockPulse(page);
  await page.goto("/get-a-price/");
  await widget(page).getByRole("button", { name: /Not a customer\? I'm offering a product or service/ }).click();
  await expect(widget(page).getByRole("heading", { level: 2 })).toHaveText("What are you offering?");
  await expect(ui(page).getByText(/Sales messages go to a separate list/)).toBeVisible();
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  await ui(page).getByLabel(/Your name/).fill("Wes Seller");
  await ui(page).getByLabel(/Email/).fill("wes@agency.example");
  await ui(page).getByRole("checkbox").check();
  await ui(page).getByRole("button", { name: "Send my message" }).click();
  await expect(ui(page).getByText("Tell us what you are offering.")).toBeVisible();
  expect(sent).toHaveLength(0);
  await ui(page).getByLabel(/Your message/).fill("We build websites.");
  await ui(page).getByRole("button", { name: "Send my message" }).click();
  await expect(widget(page).getByRole("heading", { name: "Thanks, your message is filed" })).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ kind: "sales", name: "Wes Seller", message: "We build websites.", consent: true });
  expect(sent[0]).not.toHaveProperty("budget");
  expect(sent[0]).not.toHaveProperty("journey");
});

test("quick-start links preselect the project in the widget", async ({ page }) => {
  await mockPulse(page);
  await page.goto("/get-a-price/?project=kitchen");
  await expect(widget(page).getByRole("heading", { level: 2 })).toHaveText(/budget/);
  await expect(widget(page).getByRole("list", { name: "Your answers" })).toContainText("Kitchen");
});

for (const path of ["/", "/get-a-price/"]) {
  test(`${path}: with the Pulse API down, the site's own form is shown and still works`, async ({ page }) => {
    await page.goto(path);
    await widget(page).scrollIntoViewIfNeeded();
    await expect(widget(page)).toHaveAttribute("data-state", "fallback");
    await expect(page.locator("[data-enquiry-form]")).toBeVisible();
  });
}
