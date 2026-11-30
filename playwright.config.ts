import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests run against PRODUCTION builds (`pnpm build` + `next start`):
 *  - port 3100: the real site (tests/e2e). ZN_ENABLE_DEV_ROUTES=true exposes
 *    /dev/design-system to the local test server only.
 *  - port 3101: the publishing fixture site (tests/e2e-publishing), built from
 *    tests/fixtures/sites/publishing with fictional TEST games in every
 *    publishing state (ZN_FIXTURE_SITE=publishing, output in .next-fixture/).
 *    It is built with ZN_PREVIEW_DRAFTS=true to prove a production build
 *    never exposes drafts.
 *
 * First run on a new machine:  pnpm exec playwright install chromium
 * If the Playwright browser cannot be downloaded, point to an installed
 * Chromium/Chrome with PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH.
 */
const PORT = 3100;
const FIXTURE_PORT = 3101;
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  projects: [
    {
      name: "desktop-chromium",
      testDir: "./tests/e2e",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    { name: "mobile-chromium", testDir: "./tests/e2e", use: { ...devices["Pixel 7"] } },
    {
      name: "publishing-fixture",
      testDir: "./tests/e2e-publishing",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
        baseURL: `http://localhost:${FIXTURE_PORT}`,
      },
    },
  ],
  webServer: [
    {
      command: `pnpm build && pnpm start --port ${PORT}`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
      env: { ZN_ENABLE_DEV_ROUTES: "true" },
    },
    {
      command: `pnpm build && pnpm start --port ${FIXTURE_PORT}`,
      url: `http://localhost:${FIXTURE_PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
      env: { ZN_FIXTURE_SITE: "publishing", ZN_PREVIEW_DRAFTS: "true" },
    },
  ],
});
