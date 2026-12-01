import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Automated WCAG 2.x A/AA checks with axe-core. Automated checks find only a
 * subset of issues; manual keyboard and screen-reader review is still required.
 */
const paths = [
  "/",
  "/about",
  "/support",
  "/contact",
  "/privacy",
  "/games",
  "/games/blockmates",
  "/games/blockmates/privacy",
  "/games/upcoming",
  "/no/such/page",
];

for (const path of paths) {
  test(`axe: ${path} has no WCAG A/AA violations`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const summary = results.violations.map(
      (v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s) — ${v.help}`,
    );
    expect(summary).toEqual([]);
  });
}

test("axe: mobile menu dialog has no violations when open", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile only");
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  const results = await new AxeBuilder({ page }).include("dialog").withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
});
