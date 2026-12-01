import { expect, test, type Page } from "@playwright/test";
import { trackBrowserErrors } from "./helpers";

/** W05 public company pages, shared header and footer (real content). */

const COMPANY_PAGES = ["/", "/about", "/games", "/games/upcoming", "/support", "/contact"];

async function headingOutline(page: Page): Promise<number[]> {
  return page
    .locator("main h1, main h2, main h3, main h4")
    .evaluateAll((els) => els.map((el) => Number(el.tagName.slice(1))));
}

test.describe("company pages", () => {
  test("every company page has exactly one h1, no skipped heading levels and no errors", async ({ page }) => {
    for (const path of COMPANY_PAGES) {
      const errors = trackBrowserErrors(page);
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      const levels = await headingOutline(page);
      expect(
        levels.filter((l) => l === 1),
        `${path} h1 count`,
      ).toHaveLength(1);
      expect(levels[0], `${path} starts with h1`).toBe(1);
      for (let i = 1; i < levels.length; i++) {
        expect(levels[i]! - levels[i - 1]!, `${path} heading jump at #${i}`).toBeLessThanOrEqual(1);
      }
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      expect(errors, path).toEqual([]);
    }
  });

  test("homepage: hero, featured game and About teaser only — no genre row, closing cards or logo repeat", async ({
    page,
  }) => {
    await page.goto("/");
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1 })).toHaveText("Built to Play. Designed to Think.");
    await expect(
      main.getByText(
        "We create engaging games that bring together thoughtful design, creativity and the joy of play.",
      ),
    ).toBeVisible();
    await expect(main.getByRole("link", { name: "Explore Our Games", exact: true })).toHaveAttribute(
      "href",
      "/games",
    );
    await expect(main.getByRole("link", { name: "About Us", exact: true })).toHaveAttribute("href", "/about");
    await expect(main.getByRole("heading", { name: "Featured game" })).toBeVisible();
    await expect(main.getByRole("heading", { name: "Where play meets thinking." })).toBeVisible();
    await expect(main.getByText("Thinking, intelligence and interconnected ideas.")).toBeVisible();
    await expect(main.getByRole("link", { name: "More about ZillNeuron" })).toHaveAttribute("href", "/about");
    // Removed in the W05 final refinement.
    await expect(main.getByText(/Genres we explore/)).toHaveCount(0);
    await expect(main.getByRole("heading", { name: "Find your way around" })).toHaveCount(0);
    await expect(main.getByText(/has its own look and personality/)).toHaveCount(0);
    // Section order: hero, featured, about (upcoming hidden: Blockmates is already featured).
    const sections = await main
      .locator(":scope > section")
      .evaluateAll((els) => els.map((el) => el.getAttribute("aria-labelledby")));
    expect(sections).toEqual(["home-hero-heading", "featured-games-heading", "about-intro-heading"]);
    await expect(main.locator('[data-placeholder="brand-logo"]')).toHaveCount(0);
    await expect(page.getByText("Available now")).toHaveCount(0);
  });

  test("homepage hero: compact on desktop, the featured card starts in the first 1440×900 viewport", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "desktop measurement");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const hero = (await page.locator('section[aria-labelledby="home-hero-heading"]').boundingBox())!;
    expect(hero.height).toBeGreaterThanOrEqual(420);
    expect(hero.height).toBeLessThanOrEqual(520);
    const card = (await page
      .getByRole("region", { name: "Featured game" })
      .locator("article")
      .first()
      .boundingBox())!;
    expect(card.y).toBeLessThan(900);
  });

  test("homepage slogan: two lines at 390px, no overflow at 320px", async ({ page }) => {
    for (const [width, maxLines] of [
      [390, 2],
      [320, 3],
    ] as const) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/");
      const lines = await page.locator("#home-hero-heading").evaluate((h1) => {
        const lineHeight = parseFloat(getComputedStyle(h1).lineHeight);
        return Math.round(h1.getBoundingClientRect().height / lineHeight);
      });
      expect(lines, `${width}px`).toBeLessThanOrEqual(maxLines);
      const fontSize = await page
        .locator("#home-hero-heading")
        .evaluate((h1) => parseFloat(getComputedStyle(h1).fontSize));
      expect(fontSize, `${width}px font size`).toBeGreaterThanOrEqual(32);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
    }
  });

  test("About: complete structure, links to the games portfolio", async ({ page }) => {
    await page.goto("/about");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("About ZillNeuron");
    for (const name of ["Our name", "Our philosophy", "Our approach", "Across genres", "Our games"]) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
    await expect(page.getByRole("main").getByRole("link", { name: "Explore our games" })).toHaveAttribute(
      "href",
      "/games",
    );
    await expect(page.getByRole("note")).toHaveCount(0); // no longer a placeholder page
  });

  test("Games: no empty 'Available now' section; Blockmates under in development", async ({ page }) => {
    await page.goto("/games");
    await expect(page.getByRole("heading", { name: "Available now" })).toHaveCount(0);
    const upcoming = page.getByRole("region", { name: "In development & upcoming" });
    await expect(upcoming.locator("article h3")).toHaveText(["Blockmates: Logic Puzzle"]);
    await expect(upcoming.getByText("In development", { exact: true })).toBeVisible();
    await expect(upcoming.getByText("Coming soon", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "More Games" })).toHaveCount(0);
    // One link per card (whole-card link), no nested interactive elements.
    const card = upcoming.locator("article").first();
    await expect(card.locator("a, button")).toHaveCount(1);
  });

  test("Upcoming Games: lists announced pre-release games only", async ({ page }) => {
    await page.goto("/games/upcoming");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Upcoming Games");
    await expect(page.locator("main article h3")).toHaveText(["Blockmates: Logic Puzzle"]);
  });

  test("Support hub: generated game entries, honest status, no email action", async ({ page, request }) => {
    await page.goto("/support");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Player Support");
    const hub = page.getByRole("region", { name: "Game support" });
    const entry = hub.locator("article").filter({ hasText: "Blockmates: Logic Puzzle" });
    const links = entry.getByRole("link", { name: /for Blockmates/ });
    await expect(links).toHaveCount(4);
    await expect(entry.getByText("In preparation")).toHaveCount(4);
    for (const href of await links.evaluateAll((els) => els.map((el) => el.getAttribute("href")))) {
      expect((await request.get(href!)).status(), href!).toBe(200);
    }
    await expect(page.getByText("Business email: being set up")).toBeVisible();
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  });

  test("Contact: states the mailbox is not ready and points to support", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contact");
    await expect(page.getByRole("note")).toContainText("Business email: being set up");
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Go to Player Support" })).toHaveAttribute(
      "href",
      "/support",
    );
    await expect(page.locator("form")).toHaveCount(0);
  });
});

test.describe("shared header and footer", () => {
  test("footer has Explore, Support and Legal columns on every page, including game pages", async ({
    page,
  }) => {
    for (const path of [...COMPANY_PAGES, "/games/blockmates", "/games/blockmates/privacy"]) {
      await page.goto(path);
      const footer = page.getByRole("contentinfo");
      await expect(footer.getByRole("navigation", { name: "Explore" }).getByRole("link")).toHaveText([
        "Home",
        "Games",
        "Upcoming Games",
        "About Us",
      ]);
      await expect(footer.getByRole("navigation", { name: "Support" }).getByRole("link")).toHaveText([
        "Player Support",
        "Contact",
      ]);
      const legal = footer.getByRole("navigation", { name: "Legal" });
      await expect(legal.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");
      await expect(legal.getByRole("link", { name: "Terms of Use" })).toHaveAttribute("href", "/terms");
      await expect(footer.getByText("Built to Play. Designed to Think.")).toBeVisible();
      await expect(footer).toContainText(`© ${new Date().getFullYear()} ZillNeuron`);
      await expect(footer).not.toContainText(/\bLLC\b|\bInc\b/);
    }
  });

  test("footer: exactly one Legal navigation; on phones it sits in the compact bottom row", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("navigation", { name: "Legal" })).toHaveCount(1);
    const legal = footer.getByRole("navigation", { name: "Legal" });
    const copyright = footer.getByText(`© ${new Date().getFullYear()} ZillNeuron`);
    const legalBox = (await legal.boundingBox())!;
    const copyrightBox = (await copyright.boundingBox())!;
    if (isMobile) {
      // Compact legal row directly above the copyright line, below Explore and Support.
      const support = (await footer.getByRole("navigation", { name: "Support" }).boundingBox())!;
      expect(legalBox.y).toBeGreaterThan(support.y + support.height);
      expect(copyrightBox.y - (legalBox.y + legalBox.height)).toBeLessThan(16);
      // Touch targets stay at least 44px tall.
      for (const link of await footer.getByRole("link").all()) {
        expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
      // Compact: the whole footer fits in well under one phone screen.
      expect((await footer.boundingBox())!.height).toBeLessThan(650);
    } else {
      // Desktop keeps Legal as a column beside Explore and Support.
      const explore = (await footer.getByRole("navigation", { name: "Explore" }).boundingBox())!;
      expect(Math.abs(legalBox.y - explore.y)).toBeLessThan(2);
    }
  });

  test("no social icons are shown without verified social URLs", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("contentinfo").getByRole("navigation", { name: "Follow" })).toHaveCount(0);
  });

  test("header: logo links home and the logo area aligns with page content", async ({ page, isMobile }) => {
    await page.goto("/about");
    const home = page.getByRole("banner").getByRole("link", { name: "ZillNeuron home" }).first();
    await expect(home).toHaveAttribute("href", "/");
    if (!isMobile) {
      const logoX = (await home.boundingBox())!.x;
      const titleX = (await page.getByRole("heading", { level: 1 }).boundingBox())!.x;
      expect(Math.abs(logoX - titleX)).toBeLessThanOrEqual(1);
    }
  });

  test("desktop Games menu offers only existing destinations", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop only");
    await page.goto("/");
    await page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "Games" }).click();
    const menu = page.getByRole("navigation", { name: "Main" }).getByRole("list").nth(1);
    await expect(menu.getByRole("link")).toHaveText(["All Games", "Upcoming Games"]);
  });

  test("keyboard: the first Tab stop is the skip link", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard check on desktop");
    await page.goto("/support");
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveText(/Skip to (main )?content/i);
  });
});

test.describe("approved brand assets (W05)", () => {
  async function renderedRatio(img: import("@playwright/test").Locator) {
    // Below-the-fold logos are lazy-loaded: wait until the file has actually loaded.
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
      .toBe(true);
    const box = (await img.boundingBox())!;
    const natural = await img.evaluate((el: HTMLImageElement) => el.naturalWidth / el.naturalHeight);
    return { rendered: box.width / box.height, natural, height: box.height, width: box.width };
  }

  test("header, mobile menu and footer show the approved logos, undistorted, with no placeholders", async ({
    page,
    isMobile,
  }) => {
    for (const path of ["/", "/about", "/games/blockmates"]) {
      await page.goto(path);
      await expect(page.locator('[data-placeholder="brand-logo"]')).toHaveCount(0);
      const header = page
        .getByRole("banner")
        .locator('img[src="/brand/zillneuron-compact-dark.svg"]')
        .first();
      await expect(header).toBeVisible();
      const h = await renderedRatio(header);
      expect(Math.abs(h.rendered - h.natural) / h.natural, `${path} header ratio`).toBeLessThan(0.01);
      expect(h.height).toBeGreaterThanOrEqual(26);
      const footer = page
        .getByRole("contentinfo")
        .locator('img[src="/brand/zillneuron-horizontal-dark.svg"]');
      await footer.scrollIntoViewIfNeeded();
      const f = await renderedRatio(footer);
      expect(Math.abs(f.rendered - f.natural) / f.natural, `${path} footer ratio`).toBeLessThan(0.01);
      expect(await footer.getAttribute("alt")).toBe("ZillNeuron");
    }
    if (isMobile) {
      await page.goto("/");
      await page.getByRole("button", { name: "Menu" }).click();
      const dialogLogo = page.getByRole("dialog").locator('img[src="/brand/zillneuron-compact-dark.svg"]');
      await expect(dialogLogo).toBeVisible();
      const d = await renderedRatio(dialogLogo);
      expect(Math.abs(d.rendered - d.natural) / d.natural).toBeLessThan(0.01);
    }
  });

  test("the header logo keeps its proportions and fits at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/");
    const header = page.getByRole("banner").locator('img[src="/brand/zillneuron-compact-dark.svg"]').first();
    const h = await renderedRatio(header);
    expect(Math.abs(h.rendered - h.natural) / h.natural).toBeLessThan(0.01);
    const menu = (await page.getByRole("button", { name: "Menu" }).boundingBox())!;
    const logo = (await header.boundingBox())!;
    expect(logo.x + logo.width).toBeLessThan(menu.x);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
  });

  test("icons and the default social image are declared and served", async ({ page, request }) => {
    await page.goto("/");
    const head = page.locator("head");
    await expect(head.locator('link[rel="icon"][href="/brand/favicon.ico"]')).toHaveCount(1);
    await expect(head.locator('link[rel="icon"][href="/brand/icon.png"][sizes="512x512"]')).toHaveCount(1);
    await expect(head.locator('link[rel="apple-touch-icon"][href="/brand/apple-icon.png"]')).toHaveCount(1);
    await expect(head.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      "https://zillneuron.com/brand/zillneuron-social.png",
    );
    await expect(head.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
    // Indexing stays disabled.
    await expect(head.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    for (const [url, type] of [
      ["/favicon.ico", "image/x-icon"],
      ["/brand/favicon.ico", "image/x-icon"],
      ["/brand/icon.png", "image/png"],
      ["/brand/apple-icon.png", "image/png"],
      ["/brand/zillneuron-social.png", "image/png"],
      ["/brand/zillneuron-compact-dark.svg", "image/svg+xml"],
      ["/brand/zillneuron-horizontal-dark.svg", "image/svg+xml"],
      ["/brand/zillneuron-symbol.svg", "image/svg+xml"],
    ] as const) {
      const response = await request.get(url);
      expect(response.status(), url).toBe(200);
      expect(response.headers()["content-type"], url).toContain(type);
    }
  });
});
