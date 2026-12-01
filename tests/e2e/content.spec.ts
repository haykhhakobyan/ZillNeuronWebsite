import { expect, test } from "@playwright/test";

/** W03: file-based content rendered through the public-safe provider. */
test.describe("file-based content", () => {
  test("homepage and navigation come from content files", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Independent game studio", { exact: true })).toBeVisible();
    await expect(
      page.getByText("We create engaging games that bring together thoughtful design"),
    ).toBeVisible();
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");
  });

  test("legal and support documents show placeholders, not invented text", async ({ page }) => {
    for (const path of [
      "/privacy",
      "/terms",
      "/games/blockmates/privacy",
      "/games/blockmates/delete-account",
    ]) {
      await page.goto(path);
      await expect(page.getByRole("note")).toContainText("planned for milestone W07");
      await expect(page.getByText(/Effective .* Last updated/)).toHaveCount(0);
    }
  });

  test("the contact page shows no email address before the mailbox is verified", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  });

  test("path traversal and malformed game URLs are 404", async ({ request }) => {
    for (const path of [
      "/games/..%2F..%2Fcontent%2Fsettings%2Fsite.json",
      "/games/blockmates%2F..%2Fsecret",
      "/games/blockmates/..%2Fprivacy",
      "/games/content/privacy",
      "/content/settings/site.json",
      "/content/games/blockmates/game.json",
    ]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
  });

  test("encoded dot-segments are normalized to ordinary site routes, never to files", async ({ page }) => {
    // WHATWG URL parsing turns /games/%2e%2e/privacy into /privacy before routing.
    await page.goto("/games/%2e%2e/privacy");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy Policy");
    await expect(page.getByText("Blockmates: Logic Puzzle")).toHaveCount(0);
  });

  test("redirect settings do not create open redirects", async ({ request }) => {
    const response = await request.get("/games/blockmates/", { maxRedirects: 0 });
    expect([200, 308]).toContain(response.status());
    if (response.status() === 308) expect(response.headers().location).toBe("/games/blockmates");
  });
});
