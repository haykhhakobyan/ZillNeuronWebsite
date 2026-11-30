import { describe, expect, it } from "vitest";
import {
  isAvailable,
  isFeatured,
  isListed,
  isPublic,
  isResourceAvailable,
  isUpcoming,
  upcomingExcluding,
} from "@/lib/data/visibility";
import type { Game } from "@/types/content";

function game(overrides: Partial<Game> = {}): Game {
  return {
    internalId: "test-game",
    slug: "test-game",
    title: "Test Game",
    shortName: "Test",
    genres: [],
    shortDescription: "",
    fullDescription: null,
    developer: "ZillNeuron",
    publisher: "ZillNeuron",
    gameplay: "",
    features: [],
    faq: [],
    lifecycle: "in-development",
    publication: "published",
    archived: false,
    featured: false,
    displayOrder: 1,
    appearance: { themePreset: "corporate-dark", sections: [] },
    platforms: [],
    media: {
      icon: null,
      logo: null,
      hero: null,
      promo: null,
      socialImage: null,
      screenshots: [],
      placeholderScreenshotCount: 0,
      trailer: null,
    },
    accountDeletionApplicable: false,
    seo: {},
    ...overrides,
  };
}

describe("game visibility rules", () => {
  it("never makes a draft public, whatever its lifecycle", () => {
    for (const lifecycle of ["coming-soon", "released", "beta"] as const) {
      const draft = game({ publication: "draft", lifecycle, featured: true });
      expect(isPublic(draft)).toBe(false);
      expect(isUpcoming(draft)).toBe(false);
      expect(isFeatured(draft)).toBe(false);
    }
  });

  it("lists published games in development as upcoming", () => {
    expect(isUpcoming(game({ lifecycle: "in-development" }))).toBe(true);
    expect(isUpcoming(game({ lifecycle: "beta" }))).toBe(true);
    expect(isUpcoming(game({ lifecycle: "released" }))).toBe(false);
  });

  it("requires a live platform with a store URL before a game is 'available'", () => {
    expect(isAvailable(game({ lifecycle: "released" }))).toBe(false);
    expect(
      isAvailable(
        game({
          lifecycle: "released",
          platforms: [
            { platform: "android", status: "coming-soon", showBadge: false, storeUrlConfirmed: false },
          ],
        }),
      ),
    ).toBe(false);
    expect(
      isAvailable(
        game({
          lifecycle: "released",
          platforms: [
            {
              platform: "android",
              status: "live",
              showBadge: false,
              storeUrl: "https://play.google.com/store/apps/details?id=com.example.x",
              storeUrlConfirmed: true,
            },
          ],
        }),
      ),
    ).toBe(true);
  });

  it("removes archived games from promotional listings but keeps them public", () => {
    const archived = game({ archived: true, featured: true });
    expect(isPublic(archived)).toBe(true);
    expect(isListed(archived)).toBe(false);
    expect(isFeatured(archived)).toBe(false);
    expect(isUpcoming(archived)).toBe(false);
  });

  it("does not repeat featured games in the homepage upcoming section", () => {
    const a = game({ internalId: "a", slug: "a", featured: true });
    const b = game({ internalId: "b", slug: "b" });
    expect(upcomingExcluding([a, b], [a]).map((g) => g.internalId)).toEqual(["b"]);
  });
});

describe("publication states and permanent resources (W03)", () => {
  it("treats unpublished games as not public and not listed", () => {
    const unpublished = game({ publication: "unpublished", featured: true });
    expect(isPublic(unpublished)).toBe(false);
    expect(isListed(unpublished)).toBe(false);
    expect(isFeatured(unpublished)).toBe(false);
  });

  it("keeps legal/support resources of unpublished and archived games available", () => {
    expect(isResourceAvailable(game({ publication: "unpublished" }), "placeholder")).toBe(true);
    expect(isResourceAvailable(game({ archived: true }), "placeholder")).toBe(true);
    expect(isResourceAvailable(game({ publication: "published" }), "draft")).toBe(true);
  });

  it("exposes nothing for a draft game unless the document itself is approved", () => {
    const draft = game({ publication: "draft" });
    expect(isResourceAvailable(draft, "placeholder")).toBe(false);
    expect(isResourceAvailable(draft, "draft")).toBe(false);
    expect(isResourceAvailable(draft, "approved")).toBe(true);
  });

  it("only previews drafts when the draft-preview context is set", () => {
    const draft = game({ publication: "draft" });
    expect(isPublic(draft, { draftPreview: true })).toBe(true);
    expect(isPublic(draft, { draftPreview: false })).toBe(false);
    expect(isPublic(game({ publication: "unpublished" }), { draftPreview: true })).toBe(false);
  });
});
