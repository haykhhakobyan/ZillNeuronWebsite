import { expect, test } from "@playwright/test";

test.describe("desktop navigation", () => {
  test.skip(({ isMobile }) => isMobile, "desktop only");

  test("skip link moves focus to main content", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
  });

  test("Games menu opens, closes with Escape, and navigates", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    const games = nav.getByRole("button", { name: "Games" });
    await expect(games).toHaveAttribute("aria-expanded", "false");

    await games.click();
    await expect(games).toHaveAttribute("aria-expanded", "true");
    await expect(nav.getByRole("link", { name: "Upcoming Games" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(games).toHaveAttribute("aria-expanded", "false");
    await expect(games).toBeFocused();

    await games.click();
    await nav.getByRole("link", { name: "Upcoming Games" }).click();
    await expect(page).toHaveURL(/\/games\/upcoming$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Upcoming games");
  });

  test("main links navigate and mark the current page", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    await nav.getByRole("link", { name: "About Us" }).click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(nav.getByRole("link", { name: "About Us" })).toHaveAttribute("aria-current", "page");
  });
});

test.describe("mobile navigation", () => {
  test.skip(({ isMobile }) => !isMobile, "mobile only");

  test("menu opens as a dialog, closes with Escape and after choosing a link", async ({ page }) => {
    await page.goto("/");
    const menuButton = page.getByRole("button", { name: "Menu" });
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    const box = await menuButton.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);

    await menuButton.click();
    const dialog = page.getByRole("dialog", { name: "Site menu" });
    await expect(dialog).toBeVisible();
    await expect(menuButton).toHaveAttribute("aria-expanded", "true");

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    await expect(menuButton).toBeFocused();

    await menuButton.click();
    await dialog.getByRole("link", { name: "Upcoming Games" }).click();
    await expect(page).toHaveURL(/\/games\/upcoming$/);
    await expect(dialog).toBeHidden();
  });

  test("close button closes the menu", async ({ page }) => {
    await page.goto("/games/blockmates");
    await page.getByRole("button", { name: "Menu" }).click();
    const dialog = page.getByRole("dialog", { name: "Site menu" });
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
  });
});
