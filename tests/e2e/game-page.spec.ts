import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { hasHorizontalOverflow, trackBrowserErrors } from "./helpers";

/**
 * W06 — the Blockmates landing page (built from the shared game template), its
 * screenshot gallery and viewer, and Blockmates media on corporate pages.
 */

const ratio = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const r = el.getBoundingClientRect();
      return r.width / r.height;
    });

async function loadImages(page: Page) {
  // Scroll the page and the gallery strip so lazy images load, then wait for them.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 40));
    }
    const strip = document.querySelector<HTMLElement>("[data-testid=screenshot-strip]");
    if (strip) {
      strip.scrollIntoView();
      for (let x = 0; x <= strip.scrollWidth; x += 200) {
        strip.scrollLeft = x;
        await new Promise((r) => setTimeout(r, 40));
      }
      strip.scrollLeft = 0;
    }
    window.scrollTo(0, 0);
  });
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
}

test.describe("Blockmates landing page", () => {
  test("hero shows the title as text, the approved icon and the portrait key art at 9:16", async ({
    page,
  }) => {
    const errors = trackBrowserErrors(page);
    await page.goto("/games/blockmates");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Blockmates: Logic Puzzle");
    await expect(page.getByTestId("game-hero-icon")).toBeVisible();
    const art = page.getByRole("img", { name: /real portrait gameplay screen showing level 20/ });
    await expect(art).toBeVisible();
    // W06 measurement: browser-managed loading (no preload or high priority) gave the best
    // mobile LCP, where the key art sits below the text; desktop still loads it immediately.
    await expect(art).not.toHaveAttribute("fetchpriority", "high");
    await expect
      .poll(() => art.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
      .toBe(true);
    expect(
      Math.abs(
        (await ratio(page, "section[aria-labelledby=game-title] div[style*='aspect-ratio']")) - 9 / 16,
      ),
    ).toBeLessThan(0.01);
    await expect(
      page.getByText("Move colorful blocks together and guide each one to its matching target."),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("hero fits the first desktop viewport without an oversized layout", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop layout");
    await page.goto("/games/blockmates");
    const hero = await page.locator("section[aria-labelledby=game-title]").boundingBox();
    expect(hero!.height).toBeLessThan(760);
    expect(hero!.y + hero!.height).toBeLessThanOrEqual(900);
  });

  test("phones read the title and availability before the key art", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile layout");
    await page.goto("/games/blockmates");
    const title = await page.getByRole("heading", { level: 1 }).boundingBox();
    const platforms = await page.getByRole("list", { name: "Platform availability" }).boundingBox();
    const art = await page
      .locator("section[aria-labelledby=game-title] div[style*='aspect-ratio']")
      .boundingBox();
    expect(title!.y).toBeLessThan(art!.y);
    expect(platforms!.y).toBeLessThan(art!.y);
    expect(art!.width).toBeLessThanOrEqual(272);
  });

  test("gameplay, features and resources come from content", async ({ page }) => {
    await page.goto("/games/blockmates");
    await expect(page.getByRole("heading", { level: 2, name: "One move. Every block." })).toBeVisible();
    const features = page.getByRole("region", { name: "Features" }).getByRole("heading", { level: 3 });
    await expect(features).toHaveText([
      "Move every block together",
      "Match every color",
      "Plan around obstacles",
      "Improve your solutions",
      "Earn stars",
      "Get a hint",
    ]);
    const resources = page.getByRole("region", { name: "Support & legal" });
    await expect(resources.getByRole("link")).toHaveCount(4);
    await expect(resources.getByText("In preparation")).toHaveCount(4);
    // No trailer or empty sections; no store action or private link while unreleased.
    await expect(page.getByText(/trailer/i)).toHaveCount(0);
    await expect(
      page.locator('a[href*="play.google.com"], a[href*="apps.apple.com"], a[href*="testflight"]'),
    ).toHaveCount(0);
    await expect(page.getByRole("link", { name: /download/i })).toHaveCount(0);
    await expect(page.getByRole("list", { name: "Platform availability" })).toHaveText(
      /Android\s*·\s*Coming soon/,
    );
  });

  test("gallery shows the eight authentic screenshots in order at 9:16, lazily loaded", async ({ page }) => {
    await page.goto("/games/blockmates");
    const frames = page.getByTestId("screenshot-strip").getByRole("img");
    await expect(frames).toHaveCount(8);
    const srcs = await frames.evaluateAll((imgs) =>
      imgs.map((i) => decodeURIComponent((i as HTMLImageElement).src)),
    );
    expect(srcs.map((s) => s.match(/screenshots\/(\d\d)-/)?.[1])).toEqual([
      "01",
      "02",
      "03",
      "04",
      "05",
      "06",
      "07",
      "08",
    ]);
    await expect(frames.first()).toHaveAttribute("loading", "lazy");
    await loadImages(page);
    const ratios = await page
      .getByTestId("screenshot-strip")
      .locator("div[style*='aspect-ratio']")
      .evaluateAll((els) =>
        els.map((el) => el.getBoundingClientRect().width / el.getBoundingClientRect().height),
      );
    for (const r of ratios) expect(Math.abs(r - 9 / 16)).toBeLessThan(0.01);
    await expect(frames.nth(6)).toHaveAttribute("alt", /one earned star/);
  });

  test("gallery buttons scroll the strip, never the page", async ({ page }) => {
    await page.goto("/games/blockmates");
    const strip = page.getByTestId("screenshot-strip");
    await strip.scrollIntoViewIfNeeded();
    const previous = page.getByRole("button", { name: "Previous screenshots" });
    const next = page.getByRole("button", { name: "Next screenshots" });
    await expect(previous).toBeDisabled();
    await next.click();
    await expect.poll(() => strip.evaluate((el) => el.scrollLeft)).toBeGreaterThan(50);
    await expect(previous).toBeEnabled();
    expect(await hasHorizontalOverflow(page)).toBe(false);
  });

  test("screenshot viewer: open, step with keys and buttons, Escape closes, focus returns", async ({
    page,
  }) => {
    await page.goto("/games/blockmates");
    const opener = page.getByTestId("screenshot-open").first();
    await opener.scrollIntoViewIfNeeded();
    await opener.click();
    const viewer = page.getByRole("dialog", { name: "Blockmates screenshot viewer" });
    await expect(viewer).toBeVisible();
    await expect(viewer.getByText("1 of 8")).toBeVisible();
    await expect(viewer.getByRole("button", { name: "Close screenshot viewer" })).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(viewer.getByText("2 of 8")).toBeVisible();
    await expect(viewer.getByRole("img")).toHaveAttribute("alt", /Level 2 with red and blue blocks/);
    await viewer.getByRole("button", { name: "Previous screenshot" }).click();
    await viewer.getByRole("button", { name: "Previous screenshot" }).click();
    await expect(viewer.getByText("8 of 8")).toBeVisible();
    const box = await viewer.getByTestId("viewer-image").boundingBox();
    const viewport = page.viewportSize()!;
    expect(box!.height).toBeLessThanOrEqual(viewport.height);
    expect(box!.width).toBeLessThanOrEqual(viewport.width);
    await page.keyboard.press("Escape");
    await expect(viewer).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("axe: open screenshot viewer has no violations", async ({ page }) => {
    await page.goto("/games/blockmates");
    await page.getByTestId("screenshot-open").first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    const results = await new AxeBuilder({ page })
      .include("dialog")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  test("game-specific social metadata, corporate default elsewhere, never indexable", async ({ page }) => {
    await page.goto("/games/blockmates");
    await expect(page).toHaveTitle("Blockmates: Logic Puzzle | ZillNeuron");
    const meta = (selector: string) => page.locator(selector).getAttribute("content");
    expect(await meta('meta[property="og:image"]')).toMatch(
      /\/games\/blockmates\/artwork\/blockmates-social\.png$/,
    );
    expect(await meta('meta[property="og:image:width"]')).toBe("1200");
    expect(await meta('meta[property="og:image:height"]')).toBe("630");
    expect(await meta('meta[property="og:image:alt"]')).toContain("Blockmates: Logic Puzzle");
    expect(await meta('meta[name="twitter:card"]')).toBe("summary_large_image");
    expect(await meta('meta[name="description"]')).toMatch(/^Move colorful blocks together/);
    expect(await meta('meta[name="robots"]')).toBe("noindex, nofollow");
    expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toBe(
      "https://zillneuron.com/games/blockmates",
    );
    await page.goto("/");
    expect(await meta('meta[property="og:image"]')).toMatch(/\/brand\/zillneuron-social\.png$/);
  });
});

test.describe("Blockmates media on corporate pages", () => {
  test("homepage spotlight shows the featured artwork uncropped at 4:3", async ({ page }) => {
    await page.goto("/");
    const art = page.getByTestId("spotlight-art").getByRole("img");
    await expect(art).toHaveAttribute("src", /blockmates-featured-game\.webp/);
    await art.scrollIntoViewIfNeeded();
    const box = await art.boundingBox();
    expect(Math.abs(box!.width / box!.height - 4 / 3)).toBeLessThan(0.01);
    await expect(page.getByRole("link", { name: "Explore Blockmates" })).toBeVisible();
  });

  test("portfolio and upcoming cards show artwork and the app icon, with one link each", async ({ page }) => {
    for (const path of ["/games", "/games/upcoming"]) {
      await page.goto(path);
      const card = page.locator("article", {
        has: page.getByRole("link", { name: "Blockmates: Logic Puzzle" }),
      });
      await expect(card).toHaveCount(1);
      await expect(card.getByTestId("game-card-art")).toBeVisible();
      await expect(card.locator('img[src*="blockmates-icon"]')).toBeVisible();
      await expect(card.getByRole("link")).toHaveCount(1);
    }
  });

  test("support hub shows the game icon beside its support resources", async ({ page }) => {
    await page.goto("/support");
    await expect(page.getByTestId("support-game-icon")).toBeVisible();
    await expect(page.getByRole("heading", { level: 3, name: "Blockmates: Logic Puzzle" })).toBeVisible();
  });
});

test.describe("responsive Blockmates page", () => {
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    test(`no page overflow, unclipped heading and complete artwork at ${width}px`, async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, "viewport widths are set explicitly in the desktop project");
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/games/blockmates");
      await loadImages(page);
      expect(await hasHorizontalOverflow(page)).toBe(false);
      const h1 = page.getByRole("heading", { level: 1 });
      expect(await h1.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      const hero = await ratio(page, "section[aria-labelledby=game-title] div[style*='aspect-ratio']");
      expect(Math.abs(hero - 9 / 16)).toBeLessThan(0.01);
      // Touch targets of gallery controls and resource links.
      for (const target of await page
        .locator("[aria-label$=' screenshots'], section[aria-labelledby=game-resources-heading] a")
        .all()) {
        const box = await target.boundingBox();
        expect(box!.height).toBeGreaterThanOrEqual(44);
      }
    });
  }
});
