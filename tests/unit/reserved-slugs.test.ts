import { describe, expect, it } from "vitest";
import { isValidGameSlug, RESERVED_GAME_SLUGS } from "@/lib/config/reserved-slugs";
import { gameSubRoutes } from "@/lib/config/routes";

describe("game slug rules", () => {
  it.each(["blockmates", "space-race", "game2", "ab"])("accepts %j", (slug) => {
    expect(isValidGameSlug(slug)).toBe(true);
  });

  it.each([
    "upcoming",
    "available",
    "admin",
    "api",
    "privacy",
    "dev",
    "Blockmates",
    "-bad",
    "bad-",
    "a",
    "a b",
    "x".repeat(61),
  ])("rejects %j", (slug) => {
    expect(isValidGameSlug(slug)).toBe(false);
  });

  it("reserves every per-game sub-route name", () => {
    for (const sub of gameSubRoutes) expect(RESERVED_GAME_SLUGS.has(sub)).toBe(true);
  });
});
