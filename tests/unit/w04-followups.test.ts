/**
 * W05 work on the W04 review findings:
 *  - W04-R01: a permanent per-game legal/support URL belongs to one game (its stable
 *    internalId). Matching the document type alone is not enough.
 *  - W04-R02: no contradictory availability (pre-release + store listing, a discontinued
 *    game presented as available).
 */
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { gameFile } from "@/lib/content/schemas";
import {
  isAvailable,
  isUpcoming,
  presentedPlatformStatus,
  publicStatus,
  storeActions,
} from "@/lib/data/visibility";
import type { Game, GamePlatform } from "@/types/content";
import {
  baseGame,
  createFixture,
  failing,
  gameDocuments,
  issueLines,
  type Fixture,
} from "../support/content-fixture";

let fx: Fixture;
beforeEach(() => {
  fx = createFixture();
});
afterEach(() => fx.cleanup());

const permanent = (routes: Record<string, unknown>[]) =>
  fx.write("content/settings/permanent-routes.json", {
    routes: [{ path: "/privacy", reason: "t" }, ...routes],
  });
const redirects = (list: Record<string, unknown>[]) =>
  fx.write("content/settings/redirects.json", { redirects: list });
const addGame = (slug: string, overrides: Record<string, unknown> = {}) => {
  fx.write(`content/games/${slug}/game.json`, baseGame(slug, { displayOrder: 5, ...overrides }));
  for (const [name, text] of Object.entries(
    gameDocuments(overrides.internalId ? String(overrides.internalId) : slug),
  ))
    fx.write(`content/games/${slug}/${name}`, text);
};
const text = () => issueLines(fx.load()).join("\n");

describe("W04-R01 — permanent legal URLs keep their game identity", () => {
  it("requires every per-game legal/support URL to name its game", () => {
    permanent([{ path: "/games/test-published/privacy", reason: "store listing" }]);
    expect(text()).toMatch(/does not say which game it belongs to/);
  });

  it("rejects an unknown game identity", () => {
    permanent([{ path: "/games/test-published/privacy", reason: "store", gameId: "no-such-game" }]);
    expect(text()).toMatch(/gameId "no-such-game" is not the internalId of any game/);
  });

  it("rejects gameId on a URL that is not a game URL", () => {
    permanent([{ path: "/terms", reason: "t", gameId: "test-published" }]);
    expect(text()).toMatch(/is not a game URL, so gameId does not apply/);
  });

  it("detects a slug that now belongs to a different game", () => {
    // The URL was registered for game "original-game"; a different game now uses the slug.
    addGame("original-game-renamed", { internalId: "original-game" });
    addGame("taken-slug", { internalId: "another-game" });
    permanent([{ path: "/games/taken-slug/privacy", reason: "store", gameId: "original-game" }]);
    expect(text()).toMatch(/now belongs to the game "another-game", not to "original-game"/);
  });

  it("accepts a slug rename that redirects to the same game's new URL", () => {
    addGame("new-name", { internalId: "renamed-game" });
    permanent([
      { path: "/games/old-name/privacy", reason: "store", gameId: "renamed-game" },
      { path: "/games/new-name/privacy", reason: "store", gameId: "renamed-game" },
    ]);
    redirects([
      { source: "/games/old-name/privacy", destination: "/games/new-name/privacy", permanent: true },
    ]);
    expect(failing(fx.load())).toEqual([]);
  });

  it("rejects a redirect to ANOTHER game's document of the same type", () => {
    addGame("other-game");
    permanent([{ path: "/games/retired-game/privacy", reason: "store", gameId: "test-published" }]);
    redirects([
      { source: "/games/retired-game/privacy", destination: "/games/other-game/privacy", permanent: true },
    ]);
    expect(text()).toMatch(/Another game's document cannot satisfy this game's obligation/);
  });

  it("follows redirect chains to the final game", () => {
    addGame("other-game");
    permanent([{ path: "/games/retired-game/privacy", reason: "store", gameId: "test-published" }]);
    redirects([
      { source: "/games/retired-game/privacy", destination: "/games/middle/privacy", permanent: true },
      { source: "/games/middle/privacy", destination: "/games/other-game/privacy", permanent: true },
    ]);
    expect(text()).toMatch(/which is the privacy page of "other-game"/);
  });

  it("does not let the website-wide policy stand in for a game's policy", () => {
    permanent([{ path: "/games/retired-game/privacy", reason: "store", gameId: "test-published" }]);
    redirects([{ source: "/games/retired-game/privacy", destination: "/privacy", permanent: true }]);
    expect(text()).toMatch(
      /A shared company document may cover a game only when that is explicitly established and approved/,
    );
  });

  it("keeps the real Blockmates permanent URLs tied to Blockmates", () => {
    const routes = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "content/settings/permanent-routes.json"), "utf8"),
    ) as { routes: { path: string; gameId?: string }[] };
    const blockmates = routes.routes.filter((r) => r.path.startsWith("/games/blockmates/"));
    expect(blockmates.map((r) => r.path).sort()).toEqual([
      "/games/blockmates/delete-account",
      "/games/blockmates/privacy",
      "/games/blockmates/support",
      "/games/blockmates/terms",
    ]);
    expect(blockmates.every((r) => r.gameId === "blockmates")).toBe(true);
  });
});

const PLAY = "https://play.google.com/store/apps/details?id=com.zillneuron.example";
const live = (overrides: Partial<GamePlatform> = {}): GamePlatform => ({
  platform: "android",
  status: "live",
  storeUrl: PLAY,
  storeUrlConfirmed: true,
  showBadge: false,
  ...overrides,
});
const soon: GamePlatform = {
  platform: "ios",
  status: "coming-soon",
  showBadge: false,
  storeUrlConfirmed: false,
};

function game(overrides: Partial<Game>): Game {
  const parsed = gameFile.parse(baseGame("test-game"));
  return {
    ...parsed,
    fullDescription: null,
    seo: {},
    media: { ...parsed.media, socialImage: null },
    ...overrides,
  } as Game;
}

describe("W04-R02 — no contradictory availability", () => {
  it.each(["in-development", "coming-soon", "alpha", "beta"] as const)(
    "blocks publication of a %s game with a live store listing",
    (lifecycle) => {
      fx.write(
        "content/games/test-published/game.json",
        baseGame("test-published", { lifecycle, platforms: [{ ...live(), showBadge: false }] }),
      );
      expect(failing(fx.load())).toContainEqual(
        expect.objectContaining({ severity: "publication-error", field: "platforms[0].status" }),
      );
    },
  );

  it("never offers a store action or 'Available' for a pre-release game, even in a draft preview", () => {
    for (const lifecycle of ["in-development", "coming-soon", "alpha", "beta"] as const) {
      const g = game({ lifecycle, platforms: [live()] });
      expect(storeActions(g)).toEqual([]);
      expect(isAvailable(g)).toBe(false);
      expect(isUpcoming(g)).toBe(true);
      expect(presentedPlatformStatus(g, g.platforms[0]!)).toBe("testing");
    }
  });

  it("presents a discontinued game's leftover live platform as no longer available", () => {
    const g = game({ lifecycle: "discontinued", platforms: [live()] });
    expect(publicStatus(g)).toBe("discontinued");
    expect(presentedPlatformStatus(g, g.platforms[0]!)).toBe("removed");
  });

  it("keeps the staged-release case: released, Android available, iOS coming soon", () => {
    const g = game({ lifecycle: "released", platforms: [live(), soon] });
    expect(publicStatus(g)).toBe("available");
    expect(isAvailable(g)).toBe(true);
    expect(isUpcoming(g)).toBe(false);
    expect(g.platforms.map((p) => presentedPlatformStatus(g, p))).toEqual(["live", "coming-soon"]);
  });

  it("never reads 'Available' for a released game whose link is unconfirmed", () => {
    const g = game({ lifecycle: "released", platforms: [live({ storeUrlConfirmed: false })] });
    expect(publicStatus(g)).toBe("released");
    expect(presentedPlatformStatus(g, g.platforms[0]!)).toBe("coming-soon");
  });
});
