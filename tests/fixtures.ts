import { test as base, expect } from "@playwright/test";

// 1x1 PNG. Unsplash images are stubbed so tests are deterministic and make no external requests.
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route("https://images.unsplash.com/**", (route) => route.fulfill({ body: PIXEL, contentType: "image/png" }));
    await use(page);
  },
});
export { expect };

export const PAGES = [
  "/",
  "/services/",
  "/services/kitchens/",
  "/services/bathrooms/",
  "/projects/",
  "/projects/bulimba-kitchen/",
  "/about/",
  "/faq/",
  "/get-a-price/",
  "/get-a-price/thanks/",
  "/privacy/",
  "/credits/",
];
