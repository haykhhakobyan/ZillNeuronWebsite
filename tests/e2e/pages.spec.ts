import { expect, test } from "@playwright/test";
import { hasHorizontalOverflow, trackBrowserErrors } from "./helpers";

test.describe("public pages", () => {
  test("homepage renders the approved slogan and featured game", async ({ page }) => {
    const errors = trackBrowserErrors(page);
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle("ZillNeuron — Built to Play. Designed to Think.");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Built to Play. Designed to Think.");
    await expect(page.getByRole("heading", { name: "Blockmates: Logic Puzzle" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Explore Blockmates/ })).toHaveAttribute(
      "href",
      "/games/blockmates",
    );
    // Blockmates is featured, so it is not repeated in an "Upcoming games" section.
    await expect(page.getByRole("heading", { name: "Upcoming games" })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("Blockmates page uses its own theme inside the shared corporate shell", async ({ page }) => {
    const errors = trackBrowserErrors(page);
    const response = await page.goto("/games/blockmates");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Blockmates: Logic Puzzle");

    const themed = page.locator('[data-theme="blockmates-paper-light"][data-game="blockmates"]');
    await expect(themed).toHaveCount(1);
    // Header and footer are outside the themed area.
    await expect(themed.locator("header, footer")).toHaveCount(0);
    await expect(page.locator("body > header, body header").first()).toBeVisible();

    const bg = await themed.evaluate((el) => getComputedStyle(el).backgroundColor);
    // W06: paper color sampled from the supplied Blockmates key art (#f9f1dc).
    expect(bg).toBe("rgb(249, 241, 220)");

    // No store badge / download link while the game is unreleased; no private links.
    await expect(page.locator('a[href*="play.google.com"], a[href*="apps.apple.com"]')).toHaveCount(0);
    await expect(page.getByText("Android")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("per-game support and legal locations exist", async ({ page, request }) => {
    await page.goto("/games/blockmates");
    const links = page.getByRole("region", { name: "Support & legal" }).getByRole("link");
    await expect(links).toHaveCount(4);
    for (const href of await links.evaluateAll((els) => els.map((el) => el.getAttribute("href")))) {
      expect((await request.get(href!)).status(), href!).toBe(200);
    }
  });

  test("unknown game slugs and unknown URLs return 404", async ({ request, page }) => {
    for (const path of [
      "/games/not-a-real-game",
      "/games/BLOCKMATES",
      "/games/not-a-real-game/privacy",
      "/no/such/page",
    ]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
    await page.goto("/games/not-a-real-game");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  });

  test("placeholder routes are reachable and marked noindex", async ({ page }) => {
    for (const path of ["/about", "/support", "/contact", "/privacy", "/terms", "/games/upcoming"]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    }
  });

  test("robots.txt blocks indexing before launch and sitemap is empty", async ({ request }) => {
    expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /");
    expect(await (await request.get("/sitemap.xml")).text()).not.toContain("<loc>");
  });

  test("design system review page is available to the local test server", async ({ page }) => {
    const response = await page.goto("/dev/design-system");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Design system review");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });
});

test.describe("responsive layout", () => {
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    test(`no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of [
        "/",
        "/about",
        "/games",
        "/games/upcoming",
        "/support",
        "/contact",
        "/games/blockmates",
      ]) {
        await page.goto(path);
        expect(await hasHorizontalOverflow(page), `${path} @ ${width}px`).toBe(false);
      }
    });
  }
});
