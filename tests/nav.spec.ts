import { faqs, primaryNav, projectPath, projects, rx } from "./content";
import { expect, test } from "./fixtures";

const project = projects[0]!;
const faq = faqs[0]!;

test("main nav marks the current section", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop nav links are hidden on phones; the dock covers them");
  await page.goto(projectPath(project));
  const projectsLink = primaryNav.find((i) => i.href === "/projects/")!;
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: projectsLink.label })).toHaveAttribute("aria-current", "page");
});

test("search palette opens with Ctrl+K, finds a project and navigates", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(page.locator("#search-input")).toBeFocused();
  await page.keyboard.type(project.title);
  await expect(dialog.getByRole("link").first()).toContainText(project.title);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`${rx(projectPath(project))}$`));
});

test("search finds an FAQ and opens the answer", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-search-open]").first().click();
  await page.keyboard.type(faq.question);
  await page.getByRole("dialog").getByRole("link", { name: faq.question }).click();
  await expect(page).toHaveURL(new RegExp(`/faq/#${rx(faq.id)}$`));
  await expect(page.locator(`details[id="${faq.id}"]`)).toHaveAttribute("open", "");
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
  const last = primaryNav.at(-1)!;
  await sheet.getByRole("link", { name: last.label, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${rx(last.href)}$`));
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
