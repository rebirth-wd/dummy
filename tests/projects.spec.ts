import { expect, test } from "./fixtures";

test("filters projects by room and style, and keeps the filter in the URL", async ({ page }) => {
  await page.goto("/projects/");
  const cards = page.locator("#project-list > li:visible");
  const total = await cards.count();
  expect(total).toBe(8);
  await page.getByRole("group", { name: "Room" }).getByRole("button", { name: "Kitchen" }).click();
  await expect(page.getByRole("group", { name: "Room" }).getByRole("button", { name: "Kitchen" })).toHaveAttribute("aria-pressed", "true");
  await expect(cards).toHaveCount(4);
  await expect(page.locator("#filter-status")).toHaveText("Showing 4 of 8 projects");
  await expect(page).toHaveURL(/room=kitchen/);
  await page.getByRole("group", { name: "Style" }).getByRole("button", { name: "Coastal" }).click();
  await expect(cards).toHaveCount(1);
  await page.goto("/projects/?room=laundry&style=modern");
  await expect(page.locator("#filter-empty")).toBeVisible();
  await page.getByRole("button", { name: "Show all" }).click();
  await expect(cards).toHaveCount(total);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("all projects show and the filter UI is hidden", async ({ page }) => {
    await page.goto("/projects/");
    await expect(page.locator("[data-filters]")).toBeHidden();
    await expect(page.locator("#project-list > li")).toHaveCount(8);
  });
});
