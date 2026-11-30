import { describe, expect, it } from "vitest";
import { checkStoreUrl } from "@/lib/content/url-rules";
import { gameFile } from "@/lib/content/schemas";
import {
  byDisplayOrder,
  isAvailable,
  isCatalogueOnly,
  isFeatured,
  isListed,
  isUpcoming,
  publicStatus,
  storeActions,
} from "@/lib/data/visibility";
import type { Game, GamePlatform } from "@/types/content";
import { baseGame } from "../support/content-fixture";

const PLAY = "https://play.google.com/store/apps/details?id=com.zillneuron.example";
const live = (overrides: Partial<GamePlatform> = {}): GamePlatform => ({
  platform: "android",
  status: "live",
  storeUrl: PLAY,
  storeUrlConfirmed: true,
  showBadge: false,
  ...overrides,
});

function game(overrides: Partial<Game> = {}): Game {
  const parsed = gameFile.parse(baseGame(overrides.slug ?? "test-game"));
  return {
    ...parsed,
    fullDescription: null,
    seo: {},
    media: { ...parsed.media, socialImage: null },
    ...overrides,
  } as Game;
}

describe("store URL structure", () => {
  it.each([
    ["android", PLAY],
    ["android", `${PLAY}&hl=en`],
    ["ios", "https://apps.apple.com/us/app/example-game/id1234567890"],
    ["ios", "https://apps.apple.com/app/id1234567890"],
    ["steam", "https://store.steampowered.com/app/123456/Example_Game/"],
    ["windows", "https://apps.microsoft.com/detail/9NBLGGH4NNS1"],
    ["web", "https://play.example.com/game"],
  ])("accepts %s %s", (platform, url) => {
    expect(checkStoreUrl(platform, url)).toEqual({ ok: true });
  });

  it.each([
    ["android", "https://play.google.com.evil.example/store/apps/details?id=com.a.b", /not an official/],
    ["android", "https://evil-play.google.com/store/apps/details?id=com.a.b", /not an official/],
    ["android", "https://play.google.com/store/apps/developer?id=Old+Account", /Not a Google Play listing/],
    [
      "android",
      "https://play.google.com/store/apps/details?id=com.a.b&utm_source=site",
      /Tracking parameter/,
    ],
    ["android", "https://play.google.com/store/apps/details?id=nodots", /Not a Google Play listing/],
    ["android", "https://play.google.com:8443/store/apps/details?id=com.a.b", /port/],
    ["android", "https://user:pass@play.google.com/store/apps/details?id=com.a.b", /https/],
    ["android", "http://play.google.com/store/apps/details?id=com.a.b", /https/],
    ["ios", "https://apps.apple.com/us/app/example/id12345?ct=campaign", /App Store|Tracking/],
    ["steam", "https://store.steampowered.com/search/?term=x", /Steam/],
    ["web", "javascript:alert(1)", /https/],
    ["web", "https://example.com/x#frag", /fragment/],
  ])("rejects %s %s", (platform, url, reason) => {
    const result = checkStoreUrl(platform, url);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(`${result.reason} ${result.fix}`).toMatch(reason);
  });

  it("rejects links and emails hidden in public release notes", () => {
    const parse = (releaseNote: string) =>
      gameFile.safeParse(
        baseGame("x-game", { platforms: [{ platform: "ios", status: "testing", releaseNote }] }),
      ).success;
    expect(parse("Planned for 2027")).toBe(true);
    expect(parse("Join at testflight.apple.com/join/abc")).toBe(false);
    expect(parse("Email beta@zillneuron.com")).toBe(false);
  });

  it("does not allow confirming a store link that does not exist", () => {
    const result = gameFile.safeParse(
      baseGame("x-game", {
        platforms: [{ platform: "android", status: "coming-soon", storeUrlConfirmed: true }],
      }),
    );
    expect(result.success).toBe(false);
  });
});

describe("store actions and availability", () => {
  it("requires live status, a store URL and owner confirmation", () => {
    expect(storeActions(game({ lifecycle: "released", platforms: [live()] }))).toHaveLength(1);
    expect(
      storeActions(game({ lifecycle: "released", platforms: [live({ storeUrlConfirmed: false })] })),
    ).toHaveLength(0);
    expect(
      storeActions(
        game({ lifecycle: "released", platforms: [live({ status: "removed", storeUrl: undefined })] }),
      ),
    ).toHaveLength(0);
  });

  it("never offers store actions for discontinued games", () => {
    const discontinued = game({ lifecycle: "discontinued", platforms: [live()] });
    expect(storeActions(discontinued)).toHaveLength(0);
    expect(isAvailable(discontinued)).toBe(false);
  });

  it("does not infer availability from a store URL alone", () => {
    expect(isAvailable(game({ lifecycle: "beta", platforms: [live()] }))).toBe(false);
    expect(isUpcoming(game({ lifecycle: "beta", platforms: [live()] }))).toBe(true);
  });

  it("models a staged multi-platform release: released on Android, iOS coming soon", () => {
    const staged = game({
      lifecycle: "released",
      platforms: [
        live(),
        { platform: "ios", status: "coming-soon", showBadge: false, storeUrlConfirmed: false },
      ],
    });
    expect(isAvailable(staged)).toBe(true);
    expect(isUpcoming(staged)).toBe(false);
    expect(publicStatus(staged)).toBe("available");
    expect(storeActions(staged).map((p) => p.platform)).toEqual(["android"]);
  });

  it("labels a released game without a store action as Released, not Available", () => {
    expect(publicStatus(game({ lifecycle: "released", platforms: [] }))).toBe("released");
    expect(isCatalogueOnly(game({ lifecycle: "released", platforms: [] }))).toBe(true);
    expect(publicStatus(game({ lifecycle: "coming-soon" }))).toBe("coming-soon");
  });
});

describe("featured, archived and discontinued", () => {
  it("features only published, non-archived, non-discontinued games", () => {
    expect(isFeatured(game({ featured: true }))).toBe(true);
    expect(isFeatured(game({ featured: true, publication: "draft" }))).toBe(false);
    expect(isFeatured(game({ featured: true, publication: "unpublished" }))).toBe(false);
    expect(isFeatured(game({ featured: true, archived: true }))).toBe(false);
    expect(isFeatured(game({ featured: true, lifecycle: "discontinued" }))).toBe(false);
  });

  it("keeps discontinued games listed only in the catalogue", () => {
    const discontinued = game({ lifecycle: "discontinued" });
    expect(isListed(discontinued)).toBe(true);
    expect(isUpcoming(discontinued)).toBe(false);
    expect(isAvailable(discontinued)).toBe(false);
    expect(isCatalogueOnly(discontinued)).toBe(true);
  });

  it("removes archived games from every collection", () => {
    const archived = game({ archived: true, lifecycle: "released", platforms: [live()] });
    expect([isListed, isUpcoming, isAvailable, isFeatured, isCatalogueOnly].map((f) => f(archived))).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
  });
});

describe("deterministic ordering", () => {
  it("orders by displayOrder, then title, then internalId — independent of input order", () => {
    const games = [
      game({ internalId: "c", slug: "c-game", title: "Beta", displayOrder: 2 }),
      game({ internalId: "b", slug: "b-game", title: "alpha", displayOrder: 2 }),
      game({ internalId: "a", slug: "a-game", title: "Zeta", displayOrder: 1 }),
      game({ internalId: "e", slug: "e-game", title: "Beta", displayOrder: 2 }),
    ];
    const expected = ["a", "b", "c", "e"];
    expect([...games].sort(byDisplayOrder).map((g) => g.internalId)).toEqual(expected);
    expect(
      [...games]
        .reverse()
        .sort(byDisplayOrder)
        .map((g) => g.internalId),
    ).toEqual(expected);
  });
});
