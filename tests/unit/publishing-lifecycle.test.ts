/**
 * End-to-end publishing demonstration (W04) on an isolated fixture: a new game
 * goes from the template through every publishing operation using CONTENT
 * FILES ONLY. No route, page or component is created or changed — the same
 * public access layer that renders the site is queried after every step.
 */
import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildRouteIndex } from "@/lib/content/load";
import { createPublicContentAccess } from "@/lib/content/public-access";
import { checkReleaseReadiness } from "@/lib/content/release";
import { createGameFromTemplate } from "@/lib/content/scaffold";
import { publicStatus, upcomingExcluding } from "@/lib/data/visibility";
import type { ContentRepository } from "@/lib/content/load";
import { createFixture, document, failing, type Fixture, type Json } from "../support/content-fixture";

const SLUG = "demo-quest";
const NEW_SLUG = "demo-quest-deluxe";
const STORE = "https://play.google.com/store/apps/details?id=com.example.demoquest";
let fx: Fixture;

const gameFile = (slug = SLUG) => `content/games/${slug}/game.json`;
const readGame = (slug = SLUG) => fx.readJson(gameFile(slug));
const writeGame = (changes: Json, slug = SLUG) => fx.write(gameFile(slug), { ...readGame(slug), ...changes });

function state() {
  const result = fx.load();
  expect(failing(result), JSON.stringify(failing(result), null, 2)).toEqual([]);
  const repository = result.repository as ContentRepository;
  return {
    result,
    repository,
    content: createPublicContentAccess(repository),
    preview: createPublicContentAccess(repository, { draftPreview: true }),
    routes: buildRouteIndex(repository),
  };
}
const slugs = (games: { slug: string }[]) => games.map((g) => g.slug);

beforeAll(() => {
  fx = createFixture();
  fs.cpSync(path.join(process.cwd(), "templates"), path.join(fx.root, "templates"), { recursive: true });
});
afterAll(() => fx.cleanup());

describe("new game publishing lifecycle (content files only)", () => {
  it("1. creates the game from the template as a draft", () => {
    const created = createGameFromTemplate({
      projectRoot: fx.root,
      contentDir: fx.contentDir,
      slug: SLUG,
      title: "Demo Quest",
    });
    expect(created.ok).toBe(true);
    expect(readGame()).toMatchObject({
      internalId: SLUG,
      slug: SLUG,
      publication: "draft",
      featured: false,
      title: "Demo Quest",
    });
    expect(JSON.stringify(readGame())).not.toMatch(/storeUrl/);
  });

  it("2. validates the initial draft with notices only", () => {
    const { result } = state();
    const notices = result.issues.filter((i) => i.file.includes(SLUG));
    expect(notices.length).toBeGreaterThan(0);
    expect(notices.every((i) => i.severity === "draft-incomplete")).toBe(true);
  });

  it("3–4. keeps the draft out of every listing and has no production URL", () => {
    const { content, routes } = state();
    expect(slugs(content.listedGames())).not.toContain(SLUG);
    expect(content.gameBySlug(SLUG)).toBeNull();
    expect(content.gameShell(SLUG)).toBeNull();
    expect(content.promotionalGameSlugs()).not.toContain(SLUG);
    expect(content.resourceGameSlugs("privacy")).not.toContain(SLUG);
    expect(routes.has(`/games/${SLUG}`)).toBe(false);
    expect(routes.has(`/games/${SLUG}/privacy`)).toBe(false);
  });

  it("5. is visible only in the development draft preview context", () => {
    expect(state().preview.gameBySlug(SLUG)?.title).toBe("Demo Quest");
  });

  it("6–7. publishes as an upcoming game once every placeholder is replaced", () => {
    writeGame({ publication: "published", lifecycle: "coming-soon" });
    const blocked = fx.load();
    expect(failing(blocked).some((i) => i.message.includes("template placeholder"))).toBe(true);

    writeGame({
      shortName: "Demo Quest",
      subtitle: "A fixture adventure",
      category: "Fixture",
      shortDescription: "A fixture game used to demonstrate publishing.",
      gameplay: "Fixture gameplay.",
      features: [{ title: "Fixture feature", description: "Fixture feature description." }],
      platforms: [{ platform: "android", status: "coming-soon" }],
      displayOrder: 5,
    });
    const { content, routes } = state();
    expect(slugs(content.upcomingGames())).toContain(SLUG);
    expect(slugs(content.listedGames())).toContain(SLUG);
    expect(slugs(content.availableGames())).not.toContain(SLUG);
    expect(routes.has(`/games/${SLUG}`)).toBe(true);
    expect(routes.has(`/games/${SLUG}/privacy`)).toBe(true);
  });

  it("8. can be featured, and is then not repeated in the homepage upcoming list", () => {
    writeGame({ featured: true });
    const { content } = state();
    expect(slugs(content.featuredGames())).toContain(SLUG);
    expect(slugs(upcomingExcluding(content.listedGames(), content.featuredGames()))).not.toContain(SLUG);
  });

  it("9. requires owner confirmation before a live store link is published", () => {
    writeGame({
      platforms: [
        { platform: "android", status: "live", storeUrl: STORE },
        { platform: "ios", status: "coming-soon" },
      ],
    });
    const unconfirmed = fx.load();
    expect(failing(unconfirmed).map((i) => i.field)).toContain("platforms[0].storeUrlConfirmed");

    writeGame({
      platforms: [
        { platform: "android", status: "live", storeUrl: STORE, storeUrlConfirmed: true },
        { platform: "ios", status: "coming-soon" },
      ],
    });
    // W04-R02: a confirmed live store listing while still pre-release is contradictory
    // ("upcoming" and downloadable at once) and blocks publication.
    const prerelease = fx.load();
    expect(failing(prerelease)).toContainEqual(
      expect.objectContaining({ severity: "publication-error", field: "platforms[0].status" }),
    );
    // Until launch the platform stays "testing"; the game remains upcoming without a store action.
    writeGame({
      platforms: [
        { platform: "android", status: "testing" },
        { platform: "ios", status: "coming-soon" },
      ],
    });
    const { content } = state();
    expect(slugs(content.upcomingGames())).toContain(SLUG);
    expect(slugs(content.availableGames())).not.toContain(SLUG);
  });

  it("10–11. becomes available when released, with iOS still coming soon", () => {
    writeGame({
      lifecycle: "released",
      platforms: [
        { platform: "android", status: "live", storeUrl: STORE, storeUrlConfirmed: true },
        { platform: "ios", status: "coming-soon" },
      ],
    });
    const { content } = state();
    const game = content.gameBySlug(SLUG);
    expect(slugs(content.availableGames())).toContain(SLUG);
    expect(slugs(content.upcomingGames())).not.toContain(SLUG);
    expect(game && publicStatus(game)).toBe("available");
    expect(game?.platforms.find((p) => p.platform === "ios")?.status).toBe("coming-soon");
  });

  it("12. stops being available when the platform is removed", () => {
    writeGame({
      platforms: [
        { platform: "android", status: "removed" },
        { platform: "ios", status: "coming-soon" },
      ],
    });
    const { content, result } = state();
    const game = content.gameBySlug(SLUG);
    expect(slugs(content.availableGames())).not.toContain(SLUG);
    expect(slugs(content.catalogueGames())).toContain(SLUG);
    expect(game && publicStatus(game)).toBe("released");
    expect(result.issues.some((i) => i.field === "lifecycle" && i.severity === "warning")).toBe(true);
  });

  it("13–14. unpublishing removes promotion but keeps approved legal resources", () => {
    fx.write(
      `content/games/${SLUG}/privacy.md`,
      document(
        "privacy-policy",
        SLUG,
        "approved",
        "Approved fixture policy. [Contact](mailto:fixture@example.com)\n",
      ),
    );
    writeGame({ publication: "unpublished" });
    const { content, routes } = state();
    expect(content.gameBySlug(SLUG)).toBeNull();
    expect(slugs(content.listedGames())).not.toContain(SLUG);
    expect(slugs(content.featuredGames())).not.toContain(SLUG);
    expect(routes.has(`/games/${SLUG}`)).toBe(false);
    expect(content.gameDocument(SLUG, "privacy-policy")?.status).toBe("approved");
    expect(content.gameDocument(SLUG, "account-deletion")).not.toBeNull();
    expect(routes.has(`/games/${SLUG}/delete-account`)).toBe(true);
  });

  it("15. republishing restores the page with the same permanent identifier", () => {
    writeGame({ publication: "published" });
    const { content } = state();
    expect(content.gameBySlug(SLUG)?.internalId).toBe(SLUG);
    expect(slugs(content.featuredGames())).toContain(SLUG);
  });

  it("16–17. archiving or discontinuing removes the game from active promotion", () => {
    writeGame({ archived: true });
    let { content } = state();
    expect(content.gameBySlug(SLUG)).not.toBeNull();
    expect(slugs(content.listedGames())).not.toContain(SLUG);
    expect(slugs(content.featuredGames())).not.toContain(SLUG);

    writeGame({ archived: false, lifecycle: "discontinued" });
    ({ content } = state());
    expect(slugs(content.featuredGames())).not.toContain(SLUG);
    expect(slugs(content.upcomingGames())).not.toContain(SLUG);
    expect(slugs(content.availableGames())).not.toContain(SLUG);
    expect(slugs(content.catalogueGames())).toContain(SLUG);
    expect(content.gameDocument(SLUG, "privacy-policy")?.status).toBe("approved");
  });

  it("18. renames the slug with redirects while keeping the identifier and legal URLs", () => {
    writeGame({ lifecycle: "released", platforms: [{ platform: "android", status: "removed" }] });
    fx.write("content/settings/permanent-routes.json", {
      routes: [
        { path: "/privacy", reason: "test" },
        { path: "/games/test-published/privacy", reason: "store listing", gameId: "test-published" },
        { path: `/games/${SLUG}/privacy`, reason: "published before the rename", gameId: SLUG },
      ],
    });
    state();

    // Rename without redirects: the registered permanent URL would break.
    fs.renameSync(path.join(fx.contentDir, "games", SLUG), path.join(fx.contentDir, "games", NEW_SLUG));
    writeGame({ slug: NEW_SLUG }, NEW_SLUG);
    expect(failing(fx.load()).some((i) => i.message.includes(`/games/${SLUG}/privacy`))).toBe(true);

    // A redirect to a different kind of resource does not count.
    fx.write("content/settings/redirects.json", {
      redirects: [
        { source: `/games/${SLUG}/privacy`, destination: `/games/${NEW_SLUG}/terms`, permanent: true },
      ],
    });
    expect(failing(fx.load()).some((i) => i.message.includes("not an equivalent privacy resource"))).toBe(
      true,
    );

    fx.write("content/settings/redirects.json", {
      redirects: [
        { source: `/games/${SLUG}`, destination: `/games/${NEW_SLUG}`, permanent: true },
        ...["privacy", "terms", "support", "delete-account"].map((sub) => ({
          source: `/games/${SLUG}/${sub}`,
          destination: `/games/${NEW_SLUG}/${sub}`,
          permanent: true,
        })),
      ],
    });
    const permanent = fx.readJson("content/settings/permanent-routes.json") as { routes: Json[] };
    fx.write("content/settings/permanent-routes.json", {
      routes: [
        ...permanent.routes,
        { path: `/games/${NEW_SLUG}/privacy`, reason: "after the rename", gameId: SLUG },
      ],
    });
    const { content, routes, repository } = state();
    expect(content.gameBySlug(NEW_SLUG)?.internalId).toBe(SLUG);
    expect(content.gameBySlug(SLUG)).toBeNull();
    expect(routes.has(`/games/${NEW_SLUG}`)).toBe(true);
    expect(routes.has(`/games/${SLUG}`)).toBe(false);
    expect(repository.redirects.map((r) => r.source)).toContain(`/games/${SLUG}/privacy`);
    const sitemap = content.sitemapEntries().map((e) => e.path);
    expect(sitemap).toContain(`/games/${NEW_SLUG}/privacy`);
    expect(sitemap.some((p) => p.startsWith(`/games/${SLUG}/`) || p === `/games/${SLUG}`)).toBe(false);
  });

  it("19. is valid to build, and the release check still lists honest blockers", () => {
    const { result } = state();
    const blockers = checkReleaseReadiness(result, { fixture: null });
    expect(blockers.length).toBeGreaterThan(0);
    expect(blockers.every((b) => b.severity === "release-blocker")).toBe(true);
    expect(blockers.some((b) => b.file === `content/games/${NEW_SLUG}/terms.md`)).toBe(true);
    // Approved privacy is not reported as a blocker.
    expect(blockers.some((b) => b.file === `content/games/${NEW_SLUG}/privacy.md`)).toBe(false);
  });

  it("needed no application code: only content/ changed", () => {
    const files = fs.readdirSync(fx.root);
    expect(files.sort()).toEqual(["content", "public", "templates"]);
  });
});
