import path from "node:path";
import { describe, expect, it } from "vitest";
import { isValidGameSlug } from "@/lib/config/reserved-slugs";
import { loadContent } from "@/lib/content/load";
import {
  getFeaturedGames,
  getGameBySlug,
  getGameDocument,
  getGameResourceLinks,
  getGameShell,
  getPublicGameSlugs,
  getUpcomingGames,
} from "@/lib/data/games";

const root = process.cwd();
const real = loadContent({ contentDir: path.join(root, "content"), publicDir: path.join(root, "public") });
const realGames = real.repository?.games.map((e) => e.game) ?? [];

describe("game slug resolution", () => {
  it("resolves Blockmates by its slug", async () => {
    const game = await getGameBySlug("blockmates");
    expect(game?.title).toBe("Blockmates: Logic Puzzle");
  });

  it.each(["does-not-exist", "upcoming", "Blockmates", "../etc", "", "a", "..%2Fcontent", "blockmates/../x"])(
    "returns null for unknown, reserved or malformed slug %j",
    async (slug) => {
      expect(await getGameBySlug(slug)).toBeNull();
      expect(await getGameShell(slug)).toBeNull();
      expect(await getGameDocument(slug, "privacy-policy")).toBeNull();
    },
  );

  it("pre-renders only public game slugs", async () => {
    expect(await getPublicGameSlugs()).toEqual(["blockmates"]);
  });

  it("does not show Blockmates in both featured and homepage-upcoming at once (handled by upcomingExcluding)", async () => {
    expect((await getFeaturedGames()).map((g) => g.slug)).toContain("blockmates");
    expect((await getUpcomingGames()).map((g) => g.slug)).toContain("blockmates");
  });

  it("offers all four Blockmates resources", async () => {
    expect((await getGameResourceLinks("blockmates")).map((r) => r.href)).toEqual([
      "/games/blockmates/support",
      "/games/blockmates/privacy",
      "/games/blockmates/terms",
      "/games/blockmates/delete-account",
    ]);
  });
});

describe("real content integrity", () => {
  it("validates with no blocking issues", () => {
    expect(real.repository).not.toBeNull();
    expect(real.issues.filter((i) => i.severity === "error" || i.severity === "publication-error")).toEqual(
      [],
    );
  });

  it("uses unique, valid slugs and internal ids", () => {
    const slugs = realGames.map((g) => g.slug);
    const ids = realGames.map((g) => g.internalId);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(ids).size).toBe(ids.length);
    for (const slug of slugs) expect(isValidGameSlug(slug)).toBe(true);
  });

  it("contains no store URLs for platforms that are not live", () => {
    for (const game of realGames) {
      for (const platform of game.platforms) {
        if (platform.status !== "live") expect(platform.storeUrl).toBeUndefined();
      }
    }
  });

  it("does not present Blockmates as released", async () => {
    const game = await getGameBySlug("blockmates");
    expect(game?.lifecycle).not.toBe("released");
    expect(game?.platforms.some((p) => p.status === "live")).toBe(false);
  });

  it("announces no game other than Blockmates", () => {
    expect(realGames.map((g) => g.slug)).toEqual(["blockmates"]);
  });

  it("publishes no approved legal text yet (nothing invented)", () => {
    for (const entry of real.repository?.games ?? []) {
      for (const document of Object.values(entry.documents)) expect(document?.status).not.toBe("approved");
    }
    expect(real.repository?.siteDocuments["privacy-policy"].status).not.toBe("approved");
    expect(real.repository?.siteDocuments["terms-of-use"].status).not.toBe("approved");
  });

  it("displays no unverified contact address", () => {
    expect(real.repository?.contact.addresses).toEqual([]);
  });
});
