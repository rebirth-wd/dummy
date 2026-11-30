import { photos, projectPath, projects, rx, servicePath, services, site, suburbs } from "./content";
import { expect, PAGES, test } from "./fixtures";

for (const path of PAGES) {
  test(`${path} renders with one h1, meta, canonical and valid JSON-LD`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page).toHaveTitle(new RegExp(rx(site.businessName)));
    expect(await page.locator('meta[name="description"]').getAttribute("content")).toBeTruthy();
    expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toMatch(new RegExp(`${path.replace(/\//g, "\\/")}$`));
    expect(await page.locator('meta[property="og:image"]').getAttribute("content")).toMatch(/^https:\/\//);
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
    const biz = ld["@graph"].find((t: { "@type": string }) => t["@type"] === site.schemaType);
    expect(biz.address.addressLocality).toBe(site.address.locality);
    expect(biz.areaServed).toHaveLength(suburbs.length);
    expect(biz.hasOfferCatalog.itemListElement).toHaveLength(services.length);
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
  // The colour a token resolves to on this page, whatever the client's brand overrides are.
  const token = (name: string) =>
    page.evaluate((n) => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.backgroundColor = `var(${n})`;
      const colour = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return colour;
    }, name);
  const cta = await token("--ds-color-cta");
  const bg = await token("--ds-color-bg");
  expect(cta).toMatch(/^rgb\(/);
  expect(bg).toMatch(/^rgb\(/);
  await expect(page.locator(".ds-nav__actions .ds-button").first()).toHaveCSS("background-color", cta);
  await expect(page.locator("body")).toHaveCSS("background-color", bg);
  // Every preloaded font file is self-hosted, loads, and is the face the page text actually uses.
  const preloads = await page.locator('link[rel="preload"][as="font"]').evaluateAll((ls) => ls.map((l) => (l as HTMLLinkElement).href));
  expect(preloads.length).toBeGreaterThan(0);
  for (const href of preloads) expect(new URL(href).origin).toBe(new URL(page.url()).origin);
  await page.evaluate(() => document.fonts.ready);
  const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/["']/g, "")));
  const first = (sel: string) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).fontFamily.split(",")[0]!.trim().replace(/["']/g, ""));
  expect(loaded).toContain(await first("body"));
  expect(loaded).toContain(await first("h1"));
});

test("sitemap lists pages and leaves out thanks and 404", async ({ request }) => {
  const index = await (await request.get("/sitemap-index.xml")).text();
  const url = index.match(/<loc>[^<]*\/(sitemap-0\.xml)<\/loc>/)![1];
  const map = await (await request.get(`/${url}`)).text();
  for (const p of [...services.map(servicePath), ...projects.map(projectPath), "/faq/"]) expect(map).toContain(`${p}</loc>`);
  expect(map).not.toContain("thanks");
  expect(map).not.toContain("404");
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap:");
});

test("Unsplash photos are credited on project pages", async ({ page }) => {
  const credited = projects.find((p) => photos.find((ph) => ph.id === p.cover)?.unsplash);
  test.skip(!credited, "this site uses no Unsplash photos, so there is nothing to credit");
  await page.goto(projectPath(credited!));
  await expect(page.locator(".photo-credit").first()).toContainText("on Unsplash");
  await expect(page.locator(".photo-credit a").first()).toHaveAttribute("href", new RegExp(`utm_source=${rx(site.unsplashAppName)}`));
});
