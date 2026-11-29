import { expect, test } from "./fixtures";

test("main nav marks the current section", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop nav links are hidden on phones; the dock covers them");
  await page.goto("/projects/bulimba-kitchen/");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Projects" })).toHaveAttribute("aria-current", "page");
});

test("search palette opens with Ctrl+K, finds a suburb's project and navigates", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(page.locator("#search-input")).toBeFocused();
  await page.keyboard.type("bulimba kitchen");
  await expect(dialog.getByRole("link").first()).toContainText("Bulimba");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/projects\/bulimba-kitchen\/$/);
});

test("search finds an FAQ and opens the answer", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-search-open]").first().click();
  await page.keyboard.type("deposit");
  await page.getByRole("dialog").getByRole("link", { name: /deposit/i }).click();
  await expect(page).toHaveURL(/\/faq\/#deposit$/);
  await expect(page.locator("details#deposit")).toHaveAttribute("open", "");
});

test("Escape closes the palette", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("mobile dock opens the menu sheet", async ({ page, isMobile }) => {
  test.skip(!isMobile, "dock is phone-only");
  await page.goto("/");
  const dock = page.getByRole("navigation", { name: "Quick actions" });
  await expect(dock).toBeVisible();
  await dock.getByRole("button", { name: "Menu" }).click();
  const sheet = page.getByRole("dialog", { name: "Menu" });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("link", { name: "FAQ" }).click();
  await expect(page).toHaveURL(/\/faq\/$/);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("dock Menu jumps to the footer menu and the search button stays hidden", async ({ page, isMobile }) => {
    test.skip(!isMobile, "dock is phone-only");
    await page.goto("/");
    await expect(page.locator("[data-search-open]").first()).toBeHidden();
    await page.getByRole("navigation", { name: "Quick actions" }).getByRole("link", { name: "Menu" }).click();
    await expect(page).toHaveURL(/#site-menu$/);
    await expect(page.locator("#site-menu")).toBeInViewport();
  });
});
