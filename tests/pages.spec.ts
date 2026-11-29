import { expect, PAGES, test } from "./fixtures";

for (const path of PAGES) {
  test(`${path} renders with one h1, meta, canonical and valid JSON-LD`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page).toHaveTitle(/Calder \+ Vale/);
    expect(await page.locator('meta[name="description"]').getAttribute("content")).toBeTruthy();
    expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toMatch(new RegExp(`${path.replace(/\//g, "\\/")}$`));
    expect(await page.locator('meta[property="og:image"]').getAttribute("content")).toMatch(/^https:\/\//);
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
    const biz = ld["@graph"].find((t: { "@type": string }) => t["@type"] === "HomeAndConstructionBusiness");
    expect(biz.address.addressLocality).toBe("Newstead");
    expect(biz.areaServed.length).toBeGreaterThan(10);
    expect(errors).toEqual([]);
  });
}

test("FAQ page publishes FAQPage schema for every question", async ({ page }) => {
  await page.goto("/faq/");
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
  const faq = ld["@graph"].find((t: { "@type": string }) => t["@type"] === "FAQPage");
  await expect(page.locator(".ds-faq details")).toHaveCount(faq.mainEntity.length);
});

test("unknown URL serves the 404 page", async ({ page }) => {
  await page.goto("/404/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/moved or never existed/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
});

test("design-system tokens and self-hosted fonts reach the page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".ds-nav__actions .ds-button").first()).toHaveCSS("background-color", "rgb(185, 58, 38)");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(250, 249, 253)");
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check("800 40px 'Bricolage Grotesque'"))).toBe(true);
  expect(await page.evaluate(() => document.fonts.check("16px Figtree"))).toBe(true);
});

test("sitemap lists pages and leaves out thanks and 404", async ({ request }) => {
  const index = await (await request.get("/sitemap-index.xml")).text();
  const url = index.match(/<loc>[^<]*\/(sitemap-0\.xml)<\/loc>/)![1];
  const map = await (await request.get(`/${url}`)).text();
  for (const p of ["/services/kitchens/", "/projects/bulimba-kitchen/", "/faq/"]) expect(map).toContain(`${p}</loc>`);
  expect(map).not.toContain("thanks");
  expect(map).not.toContain("404");
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap:");
});

test("Unsplash photos are credited on project pages", async ({ page }) => {
  await page.goto("/projects/bulimba-kitchen/");
  await expect(page.locator(".photo-credit").first()).toContainText("on Unsplash");
  await expect(page.locator(".photo-credit a").first()).toHaveAttribute("href", /utm_source=rebirth_dummy/);
});
