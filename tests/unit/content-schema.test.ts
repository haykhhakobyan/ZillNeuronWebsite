import { describe, expect, it } from "vitest";
import { documentFrontmatter, gameFile, navigationFile } from "@/lib/content/schemas";
import { baseGame } from "../support/content-fixture";

const parse = (overrides: Record<string, unknown>) => gameFile.safeParse(baseGame("schema-test", overrides));
const messages = (result: ReturnType<typeof parse>) =>
  result.success ? [] : result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);

describe("game file schema", () => {
  it("accepts a valid game and fills defaults", () => {
    const result = parse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.media.icon).toBeNull();
      expect(result.data.platforms[0]?.showBadge).toBe(false);
    }
  });

  it("rejects unknown fields instead of ignoring them (typos, arbitrary canonical URLs)", () => {
    expect(messages(parse({ sumbitle: "x" })).join()).toMatch(/sumbitle/);
    expect(parse({ seo: { canonical: "https://evil.example" } }).success).toBe(false);
    expect(
      parse({ appearance: { themePreset: "corporate-dark", sections: [], css: "body{}" } }).success,
    ).toBe(false);
  });

  it.each(["Blockmates", "my_game", "-game", "game-", "a", "upcoming", "admin", "../x"])(
    "rejects slug %j",
    (slug) => {
      expect(parse({ slug }).success).toBe(false);
    },
  );

  it("rejects store URLs on platforms that are not live", () => {
    const result = parse({
      platforms: [
        {
          platform: "android",
          status: "coming-soon",
          storeUrl: "https://play.google.com/store/apps/details?id=x",
        },
      ],
    });
    expect(messages(result).join()).toMatch(/only allowed when status is "live"/);
  });

  it.each([
    "https://play.google.com/apps/testing/com.zillneuron.x",
    "https://play.google.com/apps/internaltest/123",
    "https://testflight.apple.com/join/abc",
    "https://appdistribution.firebase.dev/i/abc",
  ])("rejects private testing link %s", (storeUrl) => {
    const platform = storeUrl.includes("apple") ? "ios" : "android";
    const result = parse({ lifecycle: "released", platforms: [{ platform, status: "live", storeUrl }] });
    expect(result.success).toBe(false);
  });

  it("requires the official store host for each platform", () => {
    const result = parse({
      platforms: [{ platform: "android", status: "live", storeUrl: "https://example.com/game.apk" }],
    });
    expect(messages(result).join()).toMatch(/official android store/);
  });

  it("accepts a live platform with its public store URL", () => {
    expect(
      parse({
        platforms: [
          {
            platform: "android",
            status: "live",
            storeUrl: "https://play.google.com/store/apps/details?id=com.example.x",
            showBadge: true,
          },
        ],
      }).success,
    ).toBe(true);
  });

  it.each(["javascript:alert(1)", "http://play.google.com/x", "//evil.example"])(
    "rejects unsafe store URL %s",
    (storeUrl) => {
      expect(parse({ platforms: [{ platform: "web", status: "live", storeUrl }] }).success).toBe(false);
    },
  );

  it.each([
    "/games/schema-test/../../secret.png",
    "/games/schema-test/logo.svg",
    "/games/schema-test/Hero.PNG",
    "https://cdn.example/x.png",
    "games/schema-test/x.png",
  ])("rejects media path %s", (src) => {
    expect(parse({ media: { hero: { src, width: 100, height: 100, alt: "Hero" } } }).success).toBe(false);
  });

  it("requires alt text on media", () => {
    expect(
      parse({ media: { hero: { src: "/games/schema-test/hero.png", width: 100, height: 100, alt: "" } } })
        .success,
    ).toBe(false);
  });

  it("rejects duplicate platforms, sections and screenshot orders", () => {
    expect(
      parse({
        platforms: [
          { platform: "android", status: "coming-soon" },
          { platform: "android", status: "hidden" },
        ],
      }).success,
    ).toBe(false);
    expect(
      parse({ appearance: { themePreset: "corporate-dark", sections: ["features", "features"] } }).success,
    ).toBe(false);
    const shot = (order: number) => ({
      src: "/games/schema-test/s.png",
      width: 100,
      height: 200,
      alt: "Shot",
      order,
    });
    expect(parse({ media: { screenshots: [shot(1), shot(1)] } }).success).toBe(false);
  });

  it("validates trailer ids instead of accepting embed URLs", () => {
    expect(
      parse({ media: { trailer: { provider: "youtube", videoId: "dQw4w9WgXcQ", title: "Trailer" } } })
        .success,
    ).toBe(true);
    expect(
      parse({
        media: { trailer: { provider: "youtube", videoId: "https://www.youtube.com/embed/x", title: "T" } },
      }).success,
    ).toBe(false);
  });

  it("keeps lifecycle and publication as separate, closed vocabularies", () => {
    expect(parse({ lifecycle: "published" }).success).toBe(false);
    expect(parse({ publication: "released" }).success).toBe(false);
    expect(parse({ publication: "unpublished", lifecycle: "released" }).success).toBe(true);
  });

  it("validates release dates", () => {
    expect(parse({ releaseDate: "2027-02-30" }).success).toBe(false);
    expect(parse({ releaseDate: "15/01/2027" }).success).toBe(false);
    expect(parse({ releaseDate: "2027-01-15" }).success).toBe(true);
  });
});

describe("document frontmatter schema", () => {
  const base = { type: "privacy-policy", appliesTo: "site", title: "Privacy Policy" };

  it("requires effective date, last updated and version once approved", () => {
    expect(documentFrontmatter.safeParse({ ...base, status: "approved" }).success).toBe(false);
    expect(
      documentFrontmatter.safeParse({
        ...base,
        status: "approved",
        effectiveDate: "2027-01-15",
        lastUpdated: "2027-01-15",
        version: "1.0",
      }).success,
    ).toBe(true);
  });

  it("accepts placeholder and draft without dates and rejects unknown statuses", () => {
    expect(documentFrontmatter.safeParse({ ...base, status: "placeholder" }).success).toBe(true);
    expect(documentFrontmatter.safeParse({ ...base, status: "draft" }).success).toBe(true);
    expect(documentFrontmatter.safeParse({ ...base, status: "published" }).success).toBe(false);
  });
});

describe("navigation schema", () => {
  it.each([
    "javascript:alert(1)",
    "data:text/html,x",
    "about",
    "//evil.example",
    "/games/../admin",
    "mailto:a@b.com",
  ])("rejects unsafe navigation href %s", (href) => {
    expect(navigationFile.safeParse({ main: [{ label: "X", href }], footer: [] }).success).toBe(false);
  });
});
