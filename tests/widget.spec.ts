import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { enquiryOptions, pages, products, projectOption, quotePath, rx, servicePath, services, site, supplyPath } from "./content";
import { expect, PULSE_API, test } from "./fixtures";

// The Pulse API is mocked here: no real enquiry is stored and no email is sent.
// The form settings below stand in for what the Pulse dashboard holds for this site: the same projects and
// timings as the site's own form (options.ts), no budget question and no price range (pulse-app D66).
test.skip(!site.pulseSiteKey, "Pulse is off for this site (no site key), so only the site's own form exists");

const visited = servicePath(services[0]!);
const [first, second] = enquiryOptions.projects;
const timing = enquiryOptions.timings[0]!;
/** A service the enquiry form offers as a project: its card and its page open the form with it chosen. */
const service = services.find((s) => projectOption(s.category))!;
const serviceOption = projectOption(service.category)!;

const config = {
  siteName: site.businessName,
  privacyUrl: "http://localhost:4321/privacy/",
  consentText: pages.quote.consent,
  turnstileSiteKey: null,
  form: {
    projects: enquiryOptions.projects.map(({ value, label }) => ({ value, label })),
    budgets: [],
    timings: [...enquiryOptions.timings],
    // As a business sets it in the dashboard: when they want to start must be answered (pulse-app D63).
    required: ["timing"],
  },
};

async function mockPulse(page: Page) {
  const sent: Record<string, unknown>[] = [];
  const asked: string[] = [];
  await page.route(`${PULSE_API}/v1/widget/config?key=${site.pulseSiteKey}`, (r) => {
    asked.push(r.request().url());
    return r.fulfill({ json: config, headers: { "access-control-allow-origin": "*" } });
  });
  // A reachable Pulse also answers <pulse-consent>. The banner is off for this site, as it is until the operator switches it on.
  await page.route(`${PULSE_API}/v1/consent/config?key=${site.pulseSiteKey}`, (r) =>
    r.fulfill({ json: { enabled: false, siteName: site.businessName, privacyUrl: "http://localhost:4321/privacy/", version: 1 }, headers: { "access-control-allow-origin": "*" } }),
  );
  await page.route(`${PULSE_API}/v1/enquiries`, async (r) => {
    sent.push(JSON.parse(r.request().postData() ?? "{}"));
    await r.fulfill({ status: 201, json: { id: "00000000-0000-4000-8000-000000000001", estimate: null }, headers: { "access-control-allow-origin": "*" } });
  });
  return Object.assign(sent, { asked });
}

/** The form in the page (home, Get a quote, the supply-only price list). */
const widget = (page: Page) => page.locator("pulse-enquiry#enquiry");
/** The widget UI inside the shadow root (the hidden fallback form has the same labels). */
const ui = (page: Page) => widget(page).locator(".card");
/** The enquiry window: the same form, floating over whatever page the visitor is on. */
const floating = (page: Page) => page.locator("pulse-enquiry#enquiry-window");
const win = (page: Page) => floating(page).getByRole("dialog");
const question = (page: Page) => win(page).getByRole("heading", { level: 2 });
const answers = (page: Page) => win(page).getByRole("list", { name: "Your answers" }).getByRole("button");
/** The "Get a quote" button every page has: in the header on a desktop, in the dock on a phone. */
const cta = (page: Page, isMobile: boolean) => (isMobile ? page.getByRole("navigation", { name: "Quick actions" }) : page.getByRole("banner")).getByRole("link", { name: pages.cta.primary });

const TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];
async function axe(page: Page) {
  // Let the entrance animations finish: axe measures contrast mid-fade otherwise.
  for (const host of [widget(page), floating(page)]) if (await host.count()) await host.evaluate((el) => Promise.all(el.shadowRoot!.getAnimations().map((a) => a.finished)));
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

async function fillContact(scope: ReturnType<typeof ui>) {
  await scope.getByLabel(/Your name/).fill("Sam Test");
  await scope.getByLabel(/Email/).fill("sam@example.com");
  await scope.getByRole("checkbox").check();
}

test("the Pulse widget upgrades Get a quote: it asks about the job, never a price, and sends with the local journey", async ({ page }) => {
  const sent = await mockPulse(page);
  // With the privacy banner on the page, a visit is only recorded once Pulse has said whether the banner is on.
  // A visitor reads the page for longer than that takes; the test has to wait for it, or the first page is not in the journey.
  const answered = site.pulseConsentBanner ? page.waitForResponse((r) => r.url().startsWith(`${PULSE_API}/v1/consent/config`)) : null;
  await page.goto(visited);
  await answered;
  // The reply arriving is not the visit being written down: wait until the page has stored it before leaving.
  await page.waitForFunction(() => localStorage.getItem("pulse:journey") !== null);
  await page.goto(quotePath);
  await expect(widget(page)).toHaveAttribute("data-state", "widget");
  await expect(page.locator("[data-enquiry-form]")).toBeHidden();
  // This page is about quotes, so the form does not ask "quote or supply only" first.
  await expect(ui(page).getByRole("heading", { level: 2 })).toHaveText("What's the project?");
  await widget(page).getByRole("button", { name: second!.label, exact: true }).click();
  await expect(ui(page).getByRole("heading", { level: 2 })).toHaveText("When would you like to start?");
  await widget(page).getByRole("button", { name: timing }).click();
  await ui(page).getByLabel("Suburb").fill("New Farm");
  await ui(page).getByRole("button", { name: "Next" }).click();
  await expect(ui(page).getByRole("heading", { level: 2 })).toHaveText("Where should we send your quote?");
  await expect(ui(page)).not.toContainText(/budget|ballpark|price range/i);
  await expect(ui(page).locator(".estimate")).toHaveCount(0);
  await fillContact(ui(page));
  await ui(page).getByRole("button", { name: "Send my enquiry" }).click();
  await expect(widget(page).getByRole("heading", { name: "Thanks, we have your enquiry" })).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ siteKey: site.pulseSiteKey, project: second!.value, timing, suburb: "New Farm", consent: true });
  expect(sent[0]).not.toHaveProperty("budget");
  expect(sent[0]).not.toHaveProperty("kind");
  expect((sent[0]!.journey as { pages: { path: string }[] }).pages.map((p) => p.path)).toEqual([visited, quotePath]);
  await axe(page);
});

test("the home page carries the same enquiry form, and it sends from there", async ({ page }) => {
  const sent = await mockPulse(page);
  await page.goto("/");
  // The widget only wakes when the visitor gets near it: until then the page has not called Pulse for it.
  expect(sent.asked).toEqual([]);
  await widget(page).scrollIntoViewIfNeeded();
  await expect(widget(page)).toHaveAttribute("data-state", "widget");
  await expect(page.locator("[data-enquiry-form]")).toBeHidden();
  await widget(page).getByRole("button", { name: first!.label, exact: true }).click();
  // A compulsory question offers no way round it.
  await expect(ui(page).getByRole("heading", { level: 2 })).toHaveText("When would you like to start?");
  await expect(widget(page).getByRole("button", { name: "Skip this question" })).toHaveCount(0);
  await widget(page).getByRole("button", { name: timing }).click();
  await ui(page).getByRole("button", { name: "Next" }).click(); // suburb is not compulsory here
  await fillContact(ui(page));
  await ui(page).getByRole("button", { name: "Send my enquiry" }).click();
  await expect(widget(page).getByRole("heading", { name: "Thanks, we have your enquiry" })).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ siteKey: site.pulseSiteKey, project: first!.value, timing, page: "/" });
  expect(typeof sent[0]!.elapsedMs).toBe("number");
  await axe(page);
});

test("someone selling to the business is given their own door, away from the enquiries", async ({ page }) => {
  const sent = await mockPulse(page);
  await page.goto(quotePath);
  await widget(page).getByRole("button", { name: /Not a customer\? I'm offering a product or service/ }).click();
  await expect(widget(page).getByRole("heading", { level: 2 })).toHaveText("What are you offering?");
  await expect(ui(page).getByText(/Sales messages go to a separate list/)).toBeVisible();
  await axe(page);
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

test("a link with ?project= preselects the project in the widget", async ({ page }) => {
  await mockPulse(page);
  await page.goto(`${quotePath}?project=${first!.value}`);
  await expect(widget(page).getByRole("heading", { level: 2 })).toHaveText("When would you like to start?");
  await expect(widget(page).getByRole("list", { name: "Your answers" })).toContainText(first!.label);
});

for (const path of ["/", quotePath, ...(supplyPath ? [supplyPath] : [])]) {
  test(`${path}: with the Pulse API down, the site's own form is shown and still works`, async ({ page }) => {
    await page.goto(path);
    await widget(page).scrollIntoViewIfNeeded();
    await expect(widget(page)).toHaveAttribute("data-state", "fallback");
    await expect(page.locator("[data-enquiry-form]")).toBeVisible();
  });
}

test("the Pulse form asks the business's own questions after the project and sends the answers (pulse-app D69)", async ({ page }) => {
  const own = enquiryOptions.questions.filter((q) => !q.projects?.length || q.projects.includes(first!.value));
  test.skip(own.length === 0, "this client added no questions of its own for its first project (options.ts `questions`)");
  const sent = await mockPulse(page);
  // The dashboard holds the same questions as options.ts; the first as buttons, the rest as drop-downs.
  const questions = enquiryOptions.questions.map((q, i) => ({ id: q.id, label: q.label, type: i === 0 ? "buttons" : "dropdown", options: [...q.options], required: !!q.required, projects: q.projects ? [...q.projects] : undefined }));
  await page.route(`${PULSE_API}/v1/widget/config?key=${site.pulseSiteKey}`, (r) => r.fulfill({ json: { ...config, form: { ...config.form, questions } }, headers: { "access-control-allow-origin": "*" } }));
  await page.goto(quotePath);
  await ui(page).getByRole("button", { name: first!.label, exact: true }).click();
  const answers: Record<string, string> = {};
  for (const q of own) {
    await expect(ui(page).getByRole("heading", { level: 2 })).toHaveText(q.label);
    await axe(page);
    const answer = q.options[0]!;
    if (questions.find((x) => x.id === q.id)!.type === "buttons") await ui(page).getByRole("button", { name: answer, exact: true }).click();
    else {
      await ui(page).getByLabel("Choose one").selectOption(answer);
      await ui(page).getByRole("button", { name: "Next" }).click();
    }
    answers[q.id] = answer;
  }
  await ui(page).getByRole("button", { name: timing, exact: true }).click();
  await ui(page).getByLabel("Suburb").press("Enter");
  await fillContact(ui(page));
  await ui(page).getByRole("button", { name: "Send my enquiry" }).click();
  await expect(ui(page).getByRole("heading", { level: 2 })).toHaveText("Thanks, we have your enquiry");
  expect(sent[0]).toMatchObject({ project: first!.value, answers });
});

test.describe("the enquiry window (pulse-app D66)", () => {
  test("the Get a quote button opens the guided form over the page, by keyboard, and Esc gives the page back", async ({ page, isMobile }) => {
    const sent = await mockPulse(page);
    await page.goto("/about/");
    await expect(win(page)).toBeHidden();
    // Nothing is asked of Pulse for the form until a visitor opens it.
    expect(sent.asked).toEqual([]);
    await cta(page, isMobile).focus();
    await page.keyboard.press("Enter");
    await expect(win(page)).toBeVisible();
    await expect(page).toHaveURL(/\/about\/$/);
    expect(sent.asked).toHaveLength(1);
    // With a price list the first question is which way in; without one it goes straight to the job.
    await expect(question(page)).toHaveText(products.length ? "How can we help?" : "What's the project?");
    await expect(question(page)).toBeFocused();
    await axe(page);
    if (products.length) await win(page).getByRole("button", { name: /^Get a quote/ }).press("Enter");
    await expect(question(page)).toHaveText("What's the project?");
    await win(page).getByRole("button", { name: first!.label, exact: true }).press("Enter");
    await expect(question(page)).toHaveText("When would you like to start?");
    await win(page).getByRole("button", { name: timing }).press("Enter");
    await expect(question(page)).toHaveText("Which suburb is the job in?");
    await win(page).getByLabel("Suburb").fill("Ascot");
    await page.keyboard.press("Enter");
    await expect(question(page)).toHaveText("Where should we send your quote?");
    await expect(win(page)).not.toContainText(/budget|ballpark|price range/i);
    await axe(page);
    await fillContact(win(page));
    await win(page).getByRole("button", { name: "Send my enquiry" }).click();
    await expect(question(page)).toHaveText("Thanks, we have your enquiry");
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ project: first!.value, timing, suburb: "Ascot", page: "/about/", consent: true });
    expect(sent[0]).not.toHaveProperty("kind");
    expect(sent[0]).not.toHaveProperty("budget");

    await page.keyboard.press("Escape");
    await expect(win(page)).toBeHidden();
    await expect(cta(page, isMobile)).toBeFocused();
    // The browser reports an Esc close a moment after the window is gone, and the page is let go then.
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe("hidden");
  });

  test("it can be opened from the hero, a service card and a service page, each with the project already chosen", async ({ page }) => {
    await mockPulse(page);
    const chosen = products.length ? ["Get a quote", serviceOption.label] : [serviceOption.label];
    await page.goto("/");
    await page.locator(".quick-start").getByRole("link", { name: serviceOption.label, exact: true }).click();
    await expect(win(page)).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await expect(question(page)).toHaveText("When would you like to start?");
    await expect(answers(page)).toHaveText(chosen);
    await win(page).getByRole("button", { name: "Close" }).click();
    await expect(win(page)).toBeHidden();

    await page.locator(".ds-media-card", { hasText: service.title }).first().getByRole("link", { name: new RegExp(`^${rx(pages.cta.primary)}`) }).click();
    await expect(question(page)).toHaveText("When would you like to start?");
    await expect(answers(page)).toHaveText(chosen);
    await win(page).getByRole("button", { name: "Close" }).click();

    await page.goto(servicePath(service));
    await page.locator("aside").getByRole("link", { name: pages.cta.primary }).click();
    await expect(win(page)).toBeVisible();
    await expect(answers(page)).toHaveText(chosen);
  });

  test("the corner button is on desktop pages; on a phone the dock's button does the job and the window fills the screen", async ({ page, isMobile }) => {
    test.skip(!pages.cta.launcher, "this client switched the corner button off (pages.ts cta.launcher)");
    await mockPulse(page);
    await page.goto("/faq/");
    const corner = floating(page).getByRole("button", { name: pages.cta.launcher });
    if (isMobile) {
      await expect(corner).toBeHidden();
      await cta(page, true).click();
      await expect(win(page)).toBeVisible();
      await axe(page); // also waits for the window's entrance animation
      const size = page.viewportSize()!;
      expect(await win(page).boundingBox()).toMatchObject({ x: 0, y: 0, width: size.width, height: size.height });
    } else {
      await expect(corner).toBeVisible();
      await expect(corner).toBeInViewport();
      await corner.click();
      await expect(win(page)).toBeVisible();
      // Tab never leaves the window for the page behind it.
      for (let i = 0; i < 8; i++) {
        await page.keyboard.press("Tab");
        // Focus is in the window, or has stepped out to the browser's own controls: never on the page behind.
        expect(await page.evaluate(() => document.activeElement === document.body || document.activeElement?.id === "enquiry-window")).toBe(true);
      }
    }
  });

  test("with reduced motion the window and its questions appear without animation", async ({ page, isMobile }) => {
    await mockPulse(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about/");
    await cta(page, isMobile).click();
    await expect(win(page)).toBeVisible();
    expect(await floating(page).evaluate((el) => el.shadowRoot!.getAnimations().length)).toBe(0);
  });

  test("when Pulse cannot be reached the button goes to the page with the form, as it does without JavaScript", async ({ page, isMobile }) => {
    await page.goto("/about/");
    await cta(page, isMobile).click();
    await expect(page).toHaveURL(new RegExp(`${rx(quotePath)}$`));
    await expect(page.locator("[data-enquiry-form]")).toBeVisible();
  });
});

test.describe("supply only: order a listed item at its fixed price (pulse-app D66)", () => {
  test.skip(!supplyPath, "this client sells nothing supply-only (src/content/products.ts is empty)");
  const product = products[1] ?? products[0]!;
  const price = `$${product?.price.toLocaleString("en-AU")}`;

  test("Order this opens the window with the item chosen, and the lead records the item and its listed price", async ({ page }) => {
    const sent = await mockPulse(page);
    await page.goto(supplyPath!);
    await page.locator(`#${product.id}`).getByRole("link", { name: new RegExp(`^${rx(pages.supply.order)}`) }).click();
    await expect(win(page)).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${rx(supplyPath!)}$`));
    // Which way in and which item are answered by the button: no project, budget or start date is asked.
    await expect(question(page)).toHaveText("Which suburb is it going to?");
    await expect(answers(page)).toHaveText(["Order supply only", `${product.name}, ${price}`]);
    await axe(page);
    await win(page).getByLabel("Suburb").fill("Ascot");
    await win(page).getByRole("button", { name: "Next" }).click();
    await expect(question(page)).toHaveText("Who is the order for?");
    await expect(win(page).locator(".estimate")).toContainText(product.name);
    await expect(win(page).locator(".estimate")).toContainText(price);
    await expect(win(page).locator(".estimate")).toContainText("Nothing is charged now");
    await axe(page);
    await fillContact(win(page));
    await win(page).getByRole("button", { name: "Send my order request" }).click();
    await expect(question(page)).toHaveText("Thanks, we have your order request");
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ kind: "supply", project: "supply-only", item: product.name, itemPrice: product.price, suburb: "Ascot", page: supplyPath, consent: true });
    expect(sent[0]).not.toHaveProperty("budget");
    expect(sent[0]).not.toHaveProperty("timing");
    await axe(page);
  });

  test("the order form in the page lists every item with its price and sends the same order", async ({ page }) => {
    const sent = await mockPulse(page);
    await page.goto(supplyPath!);
    await widget(page).scrollIntoViewIfNeeded();
    await expect(widget(page)).toHaveAttribute("data-state", "widget");
    await expect(ui(page).getByRole("heading", { level: 2 })).toHaveText("What would you like to order?");
    await expect(ui(page).locator(".opt")).toHaveCount(products.length);
    await axe(page);
    await ui(page).getByRole("button", { name: new RegExp(`^${rx(product.name)}`) }).click();
    await ui(page).getByRole("button", { name: "Next" }).click();
    await fillContact(ui(page));
    await ui(page).getByRole("button", { name: "Send my order request" }).click();
    await expect(widget(page).getByRole("heading", { name: "Thanks, we have your order request" })).toBeVisible();
    expect(sent[0]).toMatchObject({ kind: "supply", item: product.name, itemPrice: product.price });
  });

  test("asked from anywhere else, the window first asks quote or supply only, then shows the price list", async ({ page, isMobile }) => {
    await mockPulse(page);
    await page.goto("/about/");
    await cta(page, isMobile).click();
    await expect(question(page)).toHaveText("How can we help?");
    await win(page).getByRole("button", { name: /^Order supply only/ }).click();
    await expect(question(page)).toHaveText("What would you like to order?");
    await expect(win(page).locator(".opt")).toHaveCount(products.length);
    await expect(win(page).getByRole("button", { name: new RegExp(`^${rx(product.name)}`) })).toContainText(price);
    await axe(page);
  });
});
