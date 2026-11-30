import { pages, projects, titleCase } from "./content";
import { expect, test } from "./fixtures";

const total = projects.length;
const count = (category: string, style?: string) => projects.filter((p) => p.category === category && (!style || p.style === style)).length;
const categories = [...new Set(projects.map((p) => p.category))];
const styles = [...new Set(projects.flatMap((p) => (p.style ? [p.style] : [])))];
const { categoryLabel, styleLabel } = pages.projects;

test("filters projects by category and style, and keeps the filter in the URL", async ({ page }) => {
  await page.goto("/projects/");
  const cards = page.locator("#project-list > li:visible");
  await expect(cards).toHaveCount(total);
  const category = categories[0]!;
  const button = page.getByRole("group", { name: categoryLabel }).getByRole("button", { name: titleCase(category), exact: true });
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(cards).toHaveCount(count(category));
  await expect(page.locator("#filter-status")).toHaveText(count(category) === total ? `Showing all ${total} projects` : `Showing ${count(category)} of ${total} projects`);
  await expect(page).toHaveURL(new RegExp(`category=${category}`));

  // Second filter: only where the trade has styles (src/content/options.ts).
  const style = projects.find((p) => p.category === category && p.style)?.style;
  if (style) {
    await page.getByRole("group", { name: styleLabel }).getByRole("button", { name: titleCase(style), exact: true }).click();
    await expect(cards).toHaveCount(count(category, style));
  } else {
    await expect(page.getByRole("group", { name: styleLabel })).toHaveCount(0);
  }

  // A pair no project has shows the empty message; "Show all" brings everything back.
  const none = categories.flatMap((c) => styles.map((s) => [c, s] as const)).find(([c, s]) => count(c, s) === 0);
  if (none) {
    await page.goto(`/projects/?category=${none[0]}&style=${none[1]}`);
    await expect(page.locator("#filter-empty")).toBeVisible();
    await page.getByRole("button", { name: "Show all" }).click();
    await expect(cards).toHaveCount(total);
  }
});

test("JS-only filter controls do not shift the layout on load", async ({ page }) => {
  await page.goto("/projects/");
  await page.waitForLoadState("load");
  const cls = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let total = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) total += e.value;
        }).observe({ type: "layout-shift", buffered: true });
        setTimeout(() => resolve(total), 500);
      }),
  );
  expect(cls).toBeLessThan(0.01);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("all projects show and the filter UI is hidden", async ({ page }) => {
    await page.goto("/projects/");
    await expect(page.locator("[data-filters]")).toBeHidden();
    await expect(page.locator("#project-list > li")).toHaveCount(total);
  });
});
