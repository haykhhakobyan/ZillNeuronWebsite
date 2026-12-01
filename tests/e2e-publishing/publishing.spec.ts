import AxeBuilder from "@axe-core/playwright";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

/**
 * Publishing states on a real production build of the fixture site
 * (tests/fixtures/sites/publishing, fictional TEST games). The site was built
 * with ZN_PREVIEW_DRAFTS=true to prove production builds never preview drafts.
 *
 *   fx-upcoming      published, coming-soon, featured
 *   fx-released      published, released, Android live (confirmed) + iOS coming soon, featured
 *   fx-renamed       published, beta; renamed from fx-old-name (redirects)
 *   fx-no-platform   published, released, Android removed
 *   fx-discontinued  published, discontinued, featured (no effect), Android still marked live (warning)
 *   fx-archived      published, archived, featured (no effect)
 *   fx-unpublished   unpublished, approved privacy policy, account deletion
 *   fx-draft         draft with CANARY text
 */
const CANARIES = ["CANARY", "canary-unverified-press@zillneuron.com", "Q7Z"];

async function cardTitles(page: Page, sectionHeading: string): Promise<string[]> {
  const section = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: sectionHeading, exact: true }) });
  return section.locator("article h3").allTextContents();
}

async function expectStatus(request: APIRequestContext, path: string, status: number) {
  expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(status);
}

test("the fixture banner identifies the non-public build", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("AUTOMATED-TEST FIXTURE SITE")).toBeVisible();
  await expect(page.getByText("LOCAL DRAFT PREVIEW")).toHaveCount(0);
});

test("homepage features only eligible games, in display order, without duplicates", async ({ page }) => {
  await page.goto("/");
  expect(await cardTitles(page, "Featured games")).toEqual(["Fixture fx-upcoming", "Fixture fx-released"]);
  const upcoming = await cardTitles(page, "Upcoming games");
  expect(upcoming).toEqual(["Fixture fx-renamed"]);
});

test("games portfolio sorts games into available, upcoming and More Games", async ({ page }) => {
  await page.goto("/games");
  expect(await cardTitles(page, "Available now")).toEqual(["Fixture fx-released"]);
  expect(await cardTitles(page, "In development & upcoming")).toEqual([
    "Fixture fx-upcoming",
    "Fixture fx-renamed",
  ]);
  expect(await cardTitles(page, "More Games")).toEqual(["Fixture fx-no-platform", "Fixture fx-discontinued"]);
  const html = await page.content();
  for (const hidden of ["fx-archived", "fx-unpublished", "fx-draft"]) expect(html).not.toContain(hidden);
});

test("upcoming page lists only published pre-release games", async ({ page }) => {
  await page.goto("/games/upcoming");
  await expect(page.locator("article h3")).toHaveText(["Fixture fx-upcoming", "Fixture fx-renamed"]);
});

test("a released game offers its confirmed store link and keeps a staged platform as coming soon", async ({
  page,
}) => {
  await page.goto("/games/fx-released");
  await expect(page.getByText("Available now").first()).toBeVisible();
  const platforms = page.getByRole("list", { name: "Platform availability" }).first();
  const android = platforms.getByRole("link", { name: /Android/ });
  await expect(android).toHaveAttribute(
    "href",
    "https://play.google.com/store/apps/details?id=com.example.fixture.released",
  );
  await expect(android).toHaveAttribute("rel", "noopener noreferrer");
  await expect(platforms.getByText("iOS")).toBeVisible();
  await expect(platforms.getByRole("link", { name: /iOS/ })).toHaveCount(0);
});

test("a released game without a live platform is not presented as available", async ({ page }) => {
  await page.goto("/games/fx-no-platform");
  await expect(page.getByText("Released", { exact: true })).toBeVisible();
  await expect(page.getByText("Available now")).toHaveCount(0);
  await expect(page.getByText("is not currently available in app stores")).toBeVisible();
  await expect(page.locator('a[href*="play.google.com"]')).toHaveCount(0);
});

test("a discontinued game has no store action and is never presented as available", async ({ page }) => {
  // W04-R02: fx-discontinued still lists Android as live (a validation warning).
  for (const path of ["/games/fx-discontinued", "/games"]) {
    await page.goto(path);
    await expect(
      page.locator('a[href^="https://play.google.com"], a[href^="https://apps.apple.com"]'),
    ).toHaveCount(0);
  }
  await page.goto("/games/fx-discontinued");
  await expect(page.getByText("Discontinued", { exact: true })).toBeVisible();
  const platforms = page.getByRole("list", { name: "Platform availability" }).first();
  await expect(platforms).toContainText("No longer available");
  await expect(platforms).not.toContainText(/\bAvailable\b/);

  await page.goto("/games");
  const card = page.locator("article").filter({ hasText: "Fixture fx-discontinued" });
  await expect(card).toContainText("No longer available");
  await expect(card).not.toContainText(/\bAvailable\b/);
});

test("the support hub lists every game that still has support resources, but never drafts", async ({
  page,
}) => {
  await page.goto("/support");
  const hub = page.getByRole("region", { name: "Game support" });
  const titles = await hub.locator("article h3").allTextContents();
  expect(titles).toEqual(
    expect.arrayContaining([
      "Fixture fx-released",
      "Fixture fx-unpublished",
      "Fixture fx-archived",
      "Fixture fx-discontinued",
    ]),
  );
  expect(titles.join(" ")).not.toContain("fx-draft");
  const unpublished = hub.locator("article").filter({ hasText: "Fixture fx-unpublished" });
  // Approved privacy policy: no "In preparation" label on that row.
  const privacy = unpublished.getByRole("link", { name: /Privacy Policy for/ });
  await expect(privacy).toHaveAttribute("href", "/games/fx-unpublished/privacy");
  await expect(privacy).not.toContainText("In preparation");
  // The unpublished game has no promotional page, so the hub does not link to one.
  await expect(unpublished.getByRole("link", { name: /game page/ })).toHaveCount(0);
});

test("an archived game page stays reachable but is not promoted", async ({ page, request }) => {
  await expectStatus(request, "/games/fx-archived", 200);
  await page.goto("/");
  expect(await page.content()).not.toContain("fx-archived");
});

test("an unpublished game page is gone but its permanent resources remain", async ({ page, request }) => {
  await expectStatus(request, "/games/fx-unpublished", 404);
  await page.goto("/games/fx-unpublished/privacy");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy Policy");
  await expect(page.getByText("Fixture approved privacy policy text for automated tests.")).toBeVisible();
  await expect(
    page.getByText(/Effective November 1, 2026 · Last updated November 1, 2026 · Version fixture-1/),
  ).toBeVisible();
  await expectStatus(request, "/games/fx-unpublished/delete-account", 200);
  await expectStatus(request, "/games/fx-unpublished/terms", 200);
});

test("draft games are absent everywhere, even with draft preview set during the build", async ({
  request,
}) => {
  for (const path of [
    "/games/fx-draft",
    "/games/fx-draft/privacy",
    "/games/fx-draft/terms",
    "/games/fx-draft/support",
  ]) {
    await expectStatus(request, path, 404);
  }
  for (const path of [
    "/",
    "/games",
    "/games/upcoming",
    "/games/fx-released",
    "/sitemap.xml",
    "/robots.txt",
    "/contact",
    "/support",
  ]) {
    const body = await (await request.get(path)).text();
    for (const canary of CANARIES) expect(body, `${path} contains ${canary}`).not.toContain(canary);
  }
});

test("draft preview cannot be switched on by query strings, cookies or headers", async ({ request }) => {
  const attempts = [
    request.get("/games/fx-draft?preview=true&draft=1&__nextDraftMode=1"),
    request.get("/games/fx-draft", {
      headers: { cookie: "__prerender_bypass=1; __next_preview_data=1; ZN_PREVIEW_DRAFTS=true" },
    }),
    request.get("/games/fx-draft", {
      headers: { "x-prerender-revalidate": "1", "x-zn-preview": "true", "next-router-prefetch": "1" },
    }),
  ];
  for (const response of await Promise.all(attempts)) {
    expect(response.status()).toBe(404);
    expect(await response.text()).not.toContain("CANARY");
  }
  const home = await request.get("/?preview=true", { headers: { cookie: "__prerender_bypass=1" } });
  expect(await home.text()).not.toContain("CANARY");
});

test("a renamed slug redirects the old page and its permanent resources", async ({ page, request }) => {
  const old = await request.get("/games/fx-old-name", { maxRedirects: 0 });
  expect(old.status()).toBe(308);
  expect(old.headers().location).toBe("/games/fx-renamed");
  const oldPrivacy = await request.get("/games/fx-old-name/privacy", { maxRedirects: 0 });
  expect(oldPrivacy.status()).toBe(308);
  expect(oldPrivacy.headers().location).toBe("/games/fx-renamed/privacy");

  await page.goto("/games/fx-old-name/privacy");
  await expect(page).toHaveURL(/\/games\/fx-renamed\/privacy$/);
  await expect(page.getByText("Fixture approved privacy policy text for automated tests.")).toBeVisible();

  await page.goto("/games/fx-renamed");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://zillneuron.com/games/fx-renamed",
  );
});

test("unknown game routes are 404", async ({ request }) => {
  for (const path of [
    "/games/nope",
    "/games/nope/privacy",
    "/games/fx-released/unknown",
    "/games/fx-old-name/delete-account",
  ]) {
    await expectStatus(request, path, 404);
  }
});

test("publishing states have no automatically detectable accessibility violations", async ({ page }) => {
  for (const path of [
    "/",
    "/games",
    "/support",
    "/games/fx-released",
    "/games/fx-no-platform",
    "/games/fx-discontinued",
    "/games/fx-unpublished/privacy",
  ]) {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations.map((v) => `${path}: ${v.id}`)).toEqual([]);
  }
});
