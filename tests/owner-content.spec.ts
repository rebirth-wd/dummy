/**
 * What an owner's content changes (pulse-app D73): the blog and the gallery, which exist only once the owner has
 * published something in Pulse, and the contact details, opening hours and page words they replace. The site is
 * built a second time with tests/fixtures/pulse-data.json and served on its own port (playwright.config.ts). What to expect is read from that file through the site's own
 * readers, never typed here.
 */
import AxeBuilder from "@axe-core/playwright";
import { test as base, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { fill, pages, site } from "./content";
import { fullDate } from "../src/lib/format";
import { specialLine } from "../src/lib/hours";
import { emailAddress, ownerHours, pulseGallery, pulsePosts, pulseReviews, pulseTeam, socialLinks, withOwnerWords, type PulseData } from "../src/lib/pulse-data";
import { blogPath, galleryPath } from "../src/lib/nav";
import { PULSE_API } from "./fixtures";

const SITE = "http://localhost:4322";
const data = JSON.parse(readFileSync("tests/fixtures/pulse-data.json", "utf8")) as PulseData;
const posts = pulsePosts(data);
const photos = pulseGallery(data);
const blog = `/${pages.blog.slug}/`;
const gallery = `/${pages.gallery.slug}/`;
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
// 1x1 PNG: the fixture's pictures are never fetched from anywhere.
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

const test = base.extend({
  page: async ({ page }, use) => {
    await page.route(/^https:\/\/(?!localhost)/, (route) => (route.request().url().startsWith(PULSE_API) ? route.abort("connectionrefused") : route.fulfill({ body: PIXEL, contentType: "image/png" })));
    await use(page);
  },
});
test.use({ baseURL: SITE });

const axe = async (page: import("@playwright/test").Page) => expect((await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations).toEqual([]);
const noSideScroll = async (page: import("@playwright/test").Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
const layoutShift = (page: import("@playwright/test").Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let total = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as Array<PerformanceEntry & { value: number; hadRecentInput: boolean }>) if (!e.hadRecentInput) total += e.value;
        }).observe({ type: "layout-shift", buffered: true });
        setTimeout(() => resolve(total), 600);
      }),
  );

test("the site built without an owner's content has no blog or gallery", async ({ request }) => {
  // The committed data is empty, so the main build (port 4321) has neither page nor a link to one.
  expect(blogPath).toBeNull();
  expect(galleryPath).toBeNull();
  expect((await request.get(`http://localhost:4321${blog}`)).status()).toBe(404);
  expect((await request.get(`http://localhost:4321${gallery}`)).status()).toBe(404);
  const home = await (await request.get("http://localhost:4321/")).text();
  expect(home).not.toContain(`href="${blog}"`);
  expect(home).not.toContain(`href="${gallery}"`);
});

test("the fixture has what these tests need", () => {
  expect(posts.length).toBeGreaterThanOrEqual(2);
  expect(photos.some((p) => p.before)).toBe(true);
  expect(photos.some((p) => !p.before)).toBe(true);
  // An entry with no title, or no photo, is left out.
  expect(posts.length).toBeLessThan(data.collections.blog!.length);
  expect(photos.length).toBeLessThan(data.collections.gallery!.length);
});

test("the blog lists the owner's posts, newest first, and is in the menu", async ({ page, isMobile }) => {
  await page.goto(blog);
  await expect(page.getByRole("heading", { level: 1, name: pages.blog.heading })).toBeVisible();
  await expect(page.locator(".post-card h2")).toHaveText(posts.map((p) => p.title));
  const first = posts[0]!;
  const card = page.locator(".post-card").first();
  await expect(card.getByText(first.summary)).toBeVisible();
  if (first.date) await expect(card.getByText(fill(pages.blog.published, { date: fullDate(first.date) }))).toBeVisible();
  if (first.cover) await expect(card.getByRole("img", { name: first.cover.alt })).toBeVisible();
  if (!isMobile) await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: pages.blog.navLabel })).toHaveAttribute("aria-current", "page");
  await axe(page);
  await noSideScroll(page);
  expect(await layoutShift(page)).toBeLessThan(0.01);
  await card.getByRole("link", { name: first.title, exact: true }).click();
  await expect(page).toHaveURL(`${SITE}${blog}${first.slug}/`);
});

test("a post shows the owner's text as text: nothing in it becomes markup or script", async ({ page }) => {
  const post = posts[0]!;
  const raw = data.collections.blog![0]!.values;
  await page.goto(`${blog}${post.slug}/`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(post.title);
  await expect(page).toHaveTitle(new RegExp(post.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  const body = page.locator(".post-body");
  // The fixture's first post has a heading, bold words, a list, a picture and a link to a page of this site.
  await expect(body.locator("h2")).toHaveCount(1);
  await expect(body.locator("strong")).toHaveCount(1);
  await expect(body.locator("li")).toHaveCount(2);
  await expect(body.locator("img")).toHaveAttribute("alt", /.+/);
  await expect(body.locator("a")).toHaveCount(1);
  await expect(body.locator("a")).toHaveAttribute("href", /^\//);
  // The typed <script> is words on the page; no script element or unsafe address was written, and none ran.
  expect(JSON.stringify(raw.body)).toContain("<script>");
  await expect(body).toContainText("<script>");
  await expect(body.locator("script")).toHaveCount(0);
  expect(await body.evaluate((el) => el.innerHTML.includes("javascript:"))).toBe(false);
  expect(await page.evaluate(() => (window as unknown as { __fixture_xss?: number }).__fixture_xss)).toBeUndefined();
  await axe(page);
  await noSideScroll(page);
  await page.getByRole("link", { name: pages.blog.all }).click();
  await expect(page).toHaveURL(`${SITE}${blog}`);
});

test("two posts with the same address both get a page", async ({ page }) => {
  expect(new Set(posts.map((p) => p.slug)).size).toBe(posts.length);
  for (const post of posts) {
    await page.goto(`${blog}${post.slug}/`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(post.title);
  }
});

test("the gallery shows each photo, with the before photo beside it where there is one", async ({ page }) => {
  await page.goto(gallery);
  await expect(page.getByRole("heading", { level: 1, name: pages.gallery.heading })).toBeVisible();
  const items = page.locator(".owner-gallery__item");
  await expect(items).toHaveCount(photos.length);
  for (const [i, photo] of photos.entries()) {
    const item = items.nth(i);
    await expect(item.getByRole("img", { name: photo.photo.alt })).toBeVisible();
    await expect(item.locator("figcaption")).toHaveText(photo.caption);
    if (photo.before) {
      await expect(item.getByRole("img", { name: photo.before.alt })).toBeVisible();
      await expect(item.getByText(pages.gallery.before, { exact: true })).toBeVisible();
      await expect(item.getByText(pages.gallery.after, { exact: true })).toBeVisible();
    } else {
      await expect(item.locator("img")).toHaveCount(1);
      await expect(item.getByText(pages.gallery.before, { exact: true })).toHaveCount(0);
    }
  }
  await axe(page);
  await noSideScroll(page);
  expect(await layoutShift(page)).toBeLessThan(0.01);
});

test("search finds a post", async ({ page }) => {
  const post = posts[1]!;
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await page.keyboard.type(post.title);
  await page.getByRole("dialog").getByRole("link", { name: post.title }).first().click();
  await expect(page).toHaveURL(`${SITE}${blog}${post.slug}/`);
});

test("the owner's opening hours, public holidays, email and social page replace the site's own", async ({ page }) => {
  const hours = ownerHours(new Date().toLocaleDateString("en-CA", { timeZone: site.region.timeZone }), data)!;
  const email = emailAddress(site.email, data);
  const socials = socialLinks({}, data);
  expect(hours.lines.length).toBeGreaterThan(1);
  expect(hours.special.length).toBeGreaterThan(1);
  expect(email).not.toBe(site.email);
  expect(Object.keys(socials).length).toBeGreaterThan(0);

  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  for (const line of hours.lines) await expect(footer.getByText(line, { exact: true })).toBeVisible();
  for (const s of hours.special) await expect(footer.getByText(specialLine(s), { exact: true })).toBeVisible();
  // The site's own hours are gone, and so is a date that has passed.
  for (const h of site.hours) await expect(footer.getByText(h.label, { exact: true })).toHaveCount(0);
  await expect(footer.locator("[data-special-hours]")).toHaveCount(hours.special.length);
  await expect(footer.getByRole("link", { name: email })).toHaveAttribute("href", `mailto:${email}`);
  for (const href of Object.values(socials)) await expect(footer.locator(`a[href="${href}"]`)).toBeVisible();

  // Search engines get the same hours, and each special date with its own times (closed is 00:00 to 00:00).
  const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).flatMap((t) => {
    const parsed = JSON.parse(t) as unknown;
    return (Array.isArray(parsed) ? parsed : ((parsed as { "@graph"?: unknown[] })["@graph"] ?? [parsed])) as Array<Record<string, unknown>>;
  });
  const business = ld.find((n) => n["@type"] === site.schemaType)!;
  expect(business.email).toBe(email);
  expect(business.sameAs).toEqual(Object.values(socials));
  expect(business.openingHoursSpecification).toEqual(hours.structured.map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: h.days, opens: h.opens, closes: h.closes })));
  expect(business.specialOpeningHoursSpecification).toEqual(hours.special.map((h) => ({ "@type": "OpeningHoursSpecification", validFrom: h.date, validThrough: h.date, opens: h.opens ?? "00:00", closes: h.closes ?? "00:00" })));
  await axe(page);
  await noSideScroll(page);
});

test("the owner's words replace a page's heading, opening line and search-engine title and description", async ({ page }) => {
  const own = withOwnerWords(pages, data);
  expect(own.about.heading).not.toBe(pages.about.heading);
  expect(own.about.title).not.toBe(pages.about.title);
  expect(own.home.lead).not.toBe(pages.home.lead);

  await page.goto("/about/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(own.about.heading);
  await expect(page.getByText(own.about.lead, { exact: true })).toBeVisible();
  await expect(page).toHaveTitle(new RegExp(`^${own.about.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", own.about.description);
  await axe(page);

  // The owner's text is shown as text: its angle brackets never become markup.
  await page.goto("/");
  await expect(page.getByText(own.home.lead, { exact: true })).toBeVisible();
  await expect(page.getByText(own.home.lead, { exact: true }).locator("i")).toHaveCount(0);

  // A page the owner left alone keeps the words it was built with.
  await page.goto("/faq/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(pages.faq.heading);
});

test("the owner's team and reviews replace the ones the site was built with", async ({ page, request }) => {
  const team = pulseTeam(data);
  const reviews = pulseReviews(data);
  expect(team.length).toBeGreaterThan(1);
  expect(team.length).toBeLessThan(data.collections.team!.length);
  expect(reviews.length).toBeGreaterThan(1);
  expect(reviews.length).toBeLessThan(data.collections.testimonials!.length);

  await page.goto("/about/");
  const people = page.locator(".team-card");
  await expect(people.locator("h3")).toHaveText(team.map((t) => t.name));
  for (const [i, t] of team.entries()) {
    await expect(people.nth(i).getByText(t.role, { exact: true })).toBeVisible();
    if (t.bio) await expect(people.nth(i).getByText(t.bio, { exact: true })).toBeVisible();
  }
  // Shown as text: the bio's angle brackets never become markup.
  await expect(people.locator("b")).toHaveCount(0);
  await axe(page);

  await page.goto("/");
  const cards = page.locator(".ds-testimonial").filter({ hasText: reviews[0]!.name }).or(page.locator(".ds-testimonial").filter({ hasText: reviews[1]!.name }));
  await expect(cards).toHaveCount(Math.min(reviews.length, 3));
  for (const r of reviews.slice(0, 3)) {
    const card = page.locator(".ds-testimonial").filter({ hasText: r.name });
    await expect(card.getByText(r.quote, { exact: true })).toBeVisible();
    await expect(card.getByRole("img", { name: `Rated ${r.rating} out of 5` })).toBeVisible();
    if (r.project || r.suburb) await expect(card.getByText([r.project, r.suburb].filter(Boolean).join(", "), { exact: true })).toBeVisible();
    await expect(card.locator("i")).toHaveCount(0);
  }
  await axe(page);
  await noSideScroll(page);

  // The site built without an owner's content still shows its own people.
  const own = await (await request.get("http://localhost:4321/about/")).text();
  for (const t of team) expect(own).not.toContain(t.name);
});
