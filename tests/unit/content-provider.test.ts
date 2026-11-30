import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isDraftPreviewEnabled } from "@/lib/config/env";
import { createPublicContentAccess } from "@/lib/content/public-access";
import type { ContentRepository } from "@/lib/content/load";
import { baseGame, createFixture, document, type Fixture } from "../support/content-fixture";

let fx: Fixture;
beforeEach(() => {
  fx = createFixture();
});
afterEach(() => {
  fx.cleanup();
  vi.unstubAllEnvs();
});

function access(preview = false) {
  const { repository } = fx.load();
  expect(repository).not.toBeNull();
  return createPublicContentAccess(repository as ContentRepository, { draftPreview: preview });
}

describe("public content access", () => {
  it("never exposes a draft game through any public method", () => {
    const content = access();
    expect(content.listedGames().map((g) => g.slug)).toEqual(["test-published"]);
    expect(content.featuredGames().map((g) => g.slug)).toEqual(["test-published"]);
    expect(content.upcomingGames().map((g) => g.slug)).toEqual(["test-published"]);
    expect(content.gameBySlug("test-draft")).toBeNull();
    expect(content.gameShell("test-draft")).toBeNull();
    expect(content.gameDocument("test-draft", "privacy-policy")).toBeNull();
    expect(content.promotionalGameSlugs()).toEqual(["test-published"]);
    expect(content.resourceGameSlugs("privacy")).toEqual(["test-published"]);
  });

  it("keeps legal and support resources of an unpublished game while hiding its page", () => {
    fx.write(
      "content/games/test-published/game.json",
      baseGame("test-published", { publication: "unpublished", accountDeletionApplicable: true }),
    );
    const content = access();
    expect(content.gameBySlug("test-published")).toBeNull();
    expect(content.listedGames()).toEqual([]);
    expect(content.gameShell("test-published")?.title).toBe("Test Game test-published");
    expect(content.gameDocument("test-published", "privacy-policy")?.status).toBe("placeholder");
    expect(content.gameDocument("test-published", "account-deletion")).not.toBeNull();
    expect(content.resourceGameSlugs("delete-account")).toEqual(["test-published"]);
  });

  it("keeps archived game pages reachable but unlisted", () => {
    fx.write(
      "content/games/test-published/game.json",
      baseGame("test-published", { archived: true, featured: true, accountDeletionApplicable: true }),
    );
    const content = access();
    expect(content.gameBySlug("test-published")).not.toBeNull();
    expect(content.listedGames()).toEqual([]);
    expect(content.featuredGames()).toEqual([]);
  });

  it("serves an approved document of a draft game (owner-approved store requirement)", () => {
    fx.write(
      "content/games/test-draft/privacy.md",
      document("privacy-policy", "test-draft", "approved", "Approved policy text.\n"),
    );
    const content = access();
    expect(content.gameBySlug("test-draft")).toBeNull();
    expect(content.gameDocument("test-draft", "privacy-policy")?.status).toBe("approved");
    expect(content.gameDocument("test-draft", "terms-of-use")).toBeNull();
    expect(content.gameShell("test-draft")).not.toBeNull();
  });

  it("removes hidden (possibly unannounced) platforms from public games", () => {
    fx.write(
      "content/games/test-published/game.json",
      baseGame("test-published", {
        accountDeletionApplicable: true,
        platforms: [
          { platform: "android", status: "coming-soon" },
          { platform: "ios", status: "hidden" },
        ],
      }),
    );
    expect(
      access()
        .gameBySlug("test-published")
        ?.platforms.map((p) => p.platform),
    ).toEqual(["android"]);
  });

  it("only lists resources that are available", () => {
    expect(
      access()
        .gameResourceRoutes("test-published")
        .map((r) => r.sub),
    ).toEqual(["support", "privacy", "terms", "delete-account"]);
    expect(access().gameResourceRoutes("test-draft")).toEqual([]);
  });

  it("includes drafts only in draft-preview context", () => {
    const preview = access(true);
    expect(preview.gameBySlug("test-draft")?.title).toBe("Secret Draft Title");
    expect(access(false).gameBySlug("test-draft")).toBeNull();
  });

  it("never lists drafts or placeholders in the sitemap", () => {
    const paths = access(true)
      .sitemapEntries()
      .map((e) => e.path);
    expect(paths.some((p) => p.includes("test-draft"))).toBe(false);
    expect(paths).not.toContain("/privacy");
    expect(paths).not.toContain("/games/test-published"); // game template is still a prototype
  });

  it("lists approved documents in the sitemap with their last-updated date", () => {
    fx.write("content/company/privacy.md", document("privacy-policy", "site", "approved", "Approved.\n"));
    expect(access().sitemapEntries()).toContainEqual({ path: "/privacy", lastModified: "2026-01-01" });
  });

  it("exposes only verified contact addresses", () => {
    expect(
      access()
        .contact()
        .addresses.map((a) => a.email),
    ).toEqual(["hello@zillneuron.com"]);
  });
});

describe("draft preview switch", () => {
  it("is only possible under next dev", () => {
    vi.stubEnv("ZN_PREVIEW_DRAFTS", "true");
    vi.stubEnv("NODE_ENV", "production");
    expect(isDraftPreviewEnabled()).toBe(false);
    vi.stubEnv("NODE_ENV", "test");
    expect(isDraftPreviewEnabled()).toBe(false);
    vi.stubEnv("NODE_ENV", "development");
    expect(isDraftPreviewEnabled()).toBe(true);
    vi.stubEnv("ZN_PREVIEW_DRAFTS", "false");
    expect(isDraftPreviewEnabled()).toBe(false);
  });
});
