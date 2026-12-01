/**
 * W06 — reusable game landing page, Blockmates media and availability consistency.
 *
 * Template components are rendered to static HTML with fixture Game objects (no
 * per-game pages, no fixture media in public/). Media checks read the real files.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GameCard } from "@/components/game/GameCard";
import { GameFeatureSection } from "@/components/game/GameFeatureSection";
import { GameHero } from "@/components/game/GameHero";
import { GameplaySection } from "@/components/game/GameplaySection";
import { GameResourceLinks } from "@/components/game/GameResourceLinks";
import { GameSpotlight } from "@/components/game/GameSpotlight";
import { PlatformBadges } from "@/components/game/PlatformBadges";
import { ScreenshotGallery } from "@/components/game/ScreenshotGallery";
import { readImageSize } from "@/lib/content/image-size";
import { loadContent } from "@/lib/content/load";
import { checkReleaseReadiness } from "@/lib/content/release";
import { getGameBySlug, getGameResourceLinks, getSupportDirectory } from "@/lib/data/games";
import { presentedPlatformStatus, publicStatus, storeActions } from "@/lib/data/visibility";
import type { Game, GamePlatform, MediaAsset } from "@/types/content";
import { createFixture, failing, type Fixture } from "../support/content-fixture";

const root = path.resolve(import.meta.dirname, "../..");
const html = (element: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(element);

async function blockmates(): Promise<Game> {
  const game = await getGameBySlug("blockmates");
  if (!game) throw new Error("Blockmates must be public");
  return game;
}

/** A fixture variant of a game for template tests (never written to content/). */
function variant(
  game: Game,
  overrides: Omit<Partial<Game>, "media"> & { media?: Partial<Game["media"]> } = {},
): Game {
  return { ...game, ...overrides, media: { ...game.media, ...overrides.media } };
}

const shot = (n: number): MediaAsset & { order: number } => ({
  src: `/games/fx/screenshots/${String(n).padStart(2, "0")}.webp`,
  width: 1080,
  height: 1920,
  alt: `Fixture screenshot ${n}`,
  order: n,
});

describe("Blockmates media (W06)", () => {
  const expected: Record<string, [string, number, number]> = {
    icon: ["/games/blockmates/icon/blockmates-icon.png", 512, 512],
    logo: ["/games/blockmates/logo/blockmates-symbol.png", 1024, 1024],
    hero: ["/games/blockmates/artwork/blockmates-portrait-key-art.webp", 1080, 1920],
    promo: ["/games/blockmates/artwork/blockmates-featured-game.webp", 1600, 1200],
    socialImage: ["/games/blockmates/artwork/blockmates-social.png", 1200, 630],
  };

  it.each(Object.entries(expected))(
    "%s is the supplied asset with its real size",
    async (field, [src, w, h]) => {
      const asset = (await blockmates()).media[field as "icon" | "logo" | "hero" | "promo" | "socialImage"];
      expect(asset).toMatchObject({ src, width: w, height: h });
      expect(asset?.alt.length).toBeGreaterThan(10);
      const actual = readImageSize(path.join(root, "public", src));
      expect(actual).toMatchObject({ width: w, height: h, format: src.endsWith(".png") ? "png" : "webp" });
    },
  );

  it("shows the eight recommended authentic screenshots, in order, at 9:16", async () => {
    const { screenshots, placeholderScreenshotCount } = (await blockmates()).media;
    expect(placeholderScreenshotCount).toBe(0);
    expect(screenshots.map((s) => path.basename(s.src))).toEqual([
      "01-level-17-three-blocks.webp",
      "02-level-02-two-blocks.webp",
      "03-level-05-obstacles.webp",
      "04-level-20-three-blocks.webp",
      "05-level-25-advanced.webp",
      "06-level-06-hint.webp",
      "07-level-29-result.webp",
      "08-level-selection.webp",
    ]);
    for (const s of screenshots) {
      expect(readImageSize(path.join(root, "public", s.src))).toEqual({
        format: "webp",
        width: 1080,
        height: 1920,
      });
      expect(s.alt).toMatch(/^(Level|Level selection)/);
    }
    // The result screen shows ONE earned star — the alt text must not say otherwise.
    expect(screenshots[6]?.alt).toContain("one earned star");
  });

  it("matches the checksums of the supplied media inventory", () => {
    const inventory = JSON.parse(
      fs.readFileSync(path.join(root, "docs/media/blockmates/asset-inventory.json"), "utf8"),
    ) as { assets: { path: string; sha256: string }[] };
    expect(inventory.assets).toHaveLength(18);
    for (const asset of inventory.assets) {
      const bytes = fs.readFileSync(path.join(root, "public", asset.path));
      expect(crypto.createHash("sha256").update(bytes).digest("hex"), asset.path).toBe(asset.sha256);
    }
  });

  it("keeps the media package documents and the original background out of public/", () => {
    const publicFiles = fs.readdirSync(path.join(root, "public"), { recursive: true }).map(String);
    expect(publicFiles.some((f) => /readme|inventory|handoff|\.md$|\.json$/i.test(f))).toBe(false);
    expect(publicFiles.some((f) => /mainbackground/i.test(f))).toBe(false);
  });
});

describe("image size reader", () => {
  it("reads PNG and WebP headers and returns null for other files", () => {
    expect(readImageSize(path.join(root, "public/games/blockmates/icon/blockmates-icon.png"))).toEqual({
      format: "png",
      width: 512,
      height: 512,
    });
    expect(readImageSize(path.join(root, "package.json"))).toBeNull();
  });
});

describe("media validation (W06)", () => {
  let fx: Fixture;
  beforeEach(() => {
    fx = createFixture();
  });
  afterEach(() => fx.cleanup());

  const png = (w: number, h: number) => {
    const buffer = Buffer.alloc(33);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buffer, 0);
    buffer.writeUInt32BE(13, 8);
    buffer.write("IHDR", 12, "ascii");
    buffer.writeUInt32BE(w, 16);
    buffer.writeUInt32BE(h, 20);
    return buffer;
  };
  const icon = { src: "/games/test-published/icon.png", width: 512, height: 512, alt: "Fixture icon" };
  const file = "content/games/test-published/game.json";
  const withIcon = (declared = icon) => {
    const game = fx.readJson(file);
    fx.write(file, { ...game, media: { ...(game.media as object), icon: declared } });
  };
  const messages = () =>
    failing(fx.load())
      .map((i) => i.message)
      .join("\n");

  it("accepts a file whose declared size matches", () => {
    fs.mkdirSync(path.join(fx.publicDir, "games/test-published"), { recursive: true });
    fs.writeFileSync(path.join(fx.publicDir, "games/test-published/icon.png"), png(512, 512));
    withIcon();
    expect(messages()).toBe("");
  });

  it("blocks publication when the declared size does not match the file", () => {
    fs.mkdirSync(path.join(fx.publicDir, "games/test-published"), { recursive: true });
    fs.writeFileSync(path.join(fx.publicDir, "games/test-published/icon.png"), png(400, 300));
    withIcon();
    expect(messages()).toMatch(/Declared size 512 × 512 does not match the file \(400 × 300\)/);
  });

  it("blocks publication when the file content does not match its extension", () => {
    fs.mkdirSync(path.join(fx.publicDir, "games/test-published"), { recursive: true });
    fs.writeFileSync(path.join(fx.publicDir, "games/test-published/icon.webp"), png(512, 512));
    withIcon({ ...icon, src: "/games/test-published/icon.webp" });
    expect(messages()).toMatch(/is a PNG image but its name ends in \.webp/);
  });

  it("a featured game without spotlight artwork blocks release", () => {
    expect(fx.readJson(file).featured).toBe(true);
    const codes = checkReleaseReadiness(fx.load(), { fixture: null }).map((b) => `${b.code} ${b.field}`);
    expect(codes).toContain("missing-game-media media.promo");
  });
});

// The real content load result (with issues), for the release check.
const getContentLoadResult = () =>
  loadContent({
    contentDir: path.join(root, "content"),
    publicDir: path.join(root, "public"),
    projectRoot: root,
  });

describe("release readiness after W06", () => {
  it("clears the Blockmates missing-media blockers but keeps page approval pending", async () => {
    const blockers = checkReleaseReadiness(getContentLoadResult(), { fixture: null });
    const media = blockers.filter((b) => b.code === "missing-game-media");
    expect(media).toEqual([]);
    const template = blockers.find((b) => b.entity === "route:/games/[slug]");
    expect(template?.code).toBe("page-pending-approval");
  });
});

describe("reusable game page template (W06)", () => {
  it("never replaces the page heading with artwork and shows the icon beside the status", async () => {
    const out = html(createElement(GameHero, { game: await blockmates() }));
    expect(out).toMatch(/<h1 id="game-title"[^>]*>Blockmates: Logic Puzzle<\/h1>/);
    expect(out).toContain('data-testid="game-hero-icon"');
    expect(out).toContain("aspect-ratio:1080 / 1920");
  });

  it("lays out portrait and landscape key art at their own aspect ratio", async () => {
    const game = await blockmates();
    const landscape = variant(game, {
      media: {
        hero: { src: "/games/fx/artwork/landscape.webp", width: 1920, height: 1080, alt: "Landscape art" },
      },
    });
    const portraitOut = html(createElement(GameHero, { game }));
    const landscapeOut = html(createElement(GameHero, { game: landscape }));
    expect(portraitOut).toContain("lg:grid-cols-[minmax(0,1fr)_auto]");
    expect(landscapeOut).toContain("lg:grid-cols-2");
    expect(landscapeOut).toContain("aspect-ratio:1920 / 1080");
  });

  it("shows a labelled placeholder when a game has no key art or icon yet", async () => {
    const out = html(
      createElement(GameHero, { game: variant(await blockmates(), { media: { hero: null, icon: null } }) }),
    );
    expect(out).toContain("Placeholder: Blockmates key art or gameplay capture");
    expect(out).not.toContain("game-hero-icon");
  });

  it("renders any number of screenshots, and nothing without screenshots", () => {
    const two = html(createElement(ScreenshotGallery, { gameName: "Fx", screenshots: [shot(1), shot(2)] }));
    const eight = html(
      createElement(ScreenshotGallery, { gameName: "Fx", screenshots: [1, 2, 3, 4, 5, 6, 7, 8].map(shot) }),
    );
    expect(two.match(/data-testid="screenshot-open"/g)).toHaveLength(2);
    expect(eight.match(/data-testid="screenshot-open"/g)).toHaveLength(8);
    expect(eight).toContain("Enlarge screenshot 8 of 8: ");
    expect(eight).not.toMatch(/fetchpriority="high"/);
    expect(eight.match(/loading="lazy"/g)?.length).toBeGreaterThanOrEqual(8);
    expect(html(createElement(ScreenshotGallery, { gameName: "Fx", screenshots: [] }))).toBe("");
  });

  it("uses a three-column feature grid only for five or more features", async () => {
    const { features } = await blockmates();
    expect(features).toHaveLength(6);
    expect(html(createElement(GameFeatureSection, { features }))).toContain("lg:grid-cols-3");
    expect(html(createElement(GameFeatureSection, { features: features.slice(0, 2) }))).not.toContain(
      "lg:grid-cols-3",
    );
    expect(html(createElement(GameFeatureSection, { features: [] }))).toBe("");
  });

  it("uses the content heading for the gameplay section, with a fallback", async () => {
    const game = await blockmates();
    expect(html(createElement(GameplaySection, { game }))).toContain("One move. Every block.");
    const plain = variant(game, { gameplayTitle: undefined, media: { logo: null } });
    const out = html(createElement(GameplaySection, { game: plain }));
    expect(out).toContain("How it plays");
    expect(out).not.toContain("gameplay-logo");
  });

  it("labels placeholder legal and support documents as in preparation", async () => {
    const resources = await getGameResourceLinks("blockmates");
    expect(resources.every((r) => !r.approved)).toBe(true);
    const out = html(createElement(GameResourceLinks, { shortName: "Blockmates", resources }));
    expect(out.match(/In preparation/g)).toHaveLength(resources.length);
  });

  it("puts promotional artwork on the spotlight and cards, and the icon in the support hub", async () => {
    const game = await blockmates();
    expect(html(createElement(GameSpotlight, { game }))).toContain("blockmates-featured-game.webp");
    expect(html(createElement(GameCard, { game }))).toContain('data-testid="game-card-art"');
    expect(html(createElement(GameCard, { game: variant(game, { media: { promo: null } }) }))).not.toContain(
      "game-card-art",
    );
    const [entry] = await getSupportDirectory();
    expect(entry?.icon?.src).toBe("/games/blockmates/icon/blockmates-icon.png");
  });

  it("has no game-specific code in components or routes", () => {
    const dirs = ["src/components", "src/app/(site)/games"];
    for (const dir of dirs) {
      for (const file of fs.readdirSync(path.join(root, dir), { recursive: true }).map(String)) {
        if (!/\.tsx?$/.test(file)) continue;
        const source = fs.readFileSync(path.join(root, dir, file), "utf8");
        expect(source, `${dir}/${file}`).not.toMatch(/\/games\/blockmates|slug === "|=== "blockmates"/);
      }
    }
  });
});

describe("availability consistency on game pages (W04-R02)", () => {
  const p = (
    platform: GamePlatform["platform"],
    status: GamePlatform["status"],
    extra: Partial<GamePlatform> = {},
  ) => ({ platform, status, ...extra }) as GamePlatform;
  const play = {
    storeUrl: "https://play.google.com/store/apps/details?id=com.example.fx",
    storeUrlConfirmed: true,
  };

  const render = async (lifecycle: Game["lifecycle"], platforms: GamePlatform[]) => {
    const game = variant(await blockmates(), { lifecycle, platforms });
    return {
      game,
      hero: html(createElement(GameHero, { game })),
      card: html(createElement(GameCard, { game })),
    };
  };

  it("a pre-release game never shows a store action, even with a confirmed live URL", async () => {
    const { game, hero } = await render("in-development", [p("android", "live", play)]);
    expect(storeActions(game)).toEqual([]);
    expect(hero).not.toContain("play.google.com");
    expect(hero).toContain("In development");
    expect(hero).toContain("not yet available in app stores");
  });

  it("a released game can be live on Android while iOS is still coming soon", async () => {
    const { game, hero, card } = await render("released", [
      p("android", "live", play),
      p("ios", "coming-soon"),
    ]);
    expect(publicStatus(game)).toBe("available");
    expect(hero).toContain('href="https://play.google.com/store/apps/details?id=com.example.fx"');
    expect(hero.match(/<a href="https:\/\//g)).toHaveLength(1);
    expect(hero).toMatch(/iOS<\/span>.*Coming soon/s);
    expect(hero).not.toContain("not currently available");
    // Cards stay informational: one link (the title), never a nested store link.
    expect(card).not.toContain("play.google.com");
  });

  it("an unconfirmed store URL creates no acquisition link", async () => {
    const { game, hero } = await render("released", [
      p("android", "live", { storeUrl: play.storeUrl, storeUrlConfirmed: false }),
    ]);
    expect(storeActions(game)).toEqual([]);
    expect(publicStatus(game)).toBe("released");
    expect(hero).not.toContain("play.google.com");
    expect(hero).toContain("not currently available in app stores");
  });

  it("a removed platform never links to a store", async () => {
    const { hero } = await render("released", [p("android", "removed", play)]);
    expect(hero).not.toContain("play.google.com");
    expect(hero).toContain("No longer available");
  });

  it("a discontinued game is never presented as available", async () => {
    const { game, hero } = await render("discontinued", [p("android", "live", play)]);
    expect(publicStatus(game)).toBe("discontinued");
    expect(presentedPlatformStatus(game, game.platforms[0]!)).toBe("removed");
    expect(hero).not.toContain("play.google.com");
    expect(hero).toContain("has been discontinued");
  });

  it("status badge, platform text and badges agree for the current Blockmates content", async () => {
    const game = await blockmates();
    expect(game.lifecycle).toBe("in-development");
    expect(game.platforms).toEqual([expect.objectContaining({ platform: "android", status: "coming-soon" })]);
    const badges = html(createElement(PlatformBadges, { game, storeLinks: true, gameName: "Blockmates" }));
    expect(badges).toContain("Coming soon");
    expect(badges).not.toContain("<a ");
  });
});

describe("fixture sites and the shared public folder", () => {
  it("only fixture builds skip the real site's game media folders", async () => {
    const { resolveContentRoots } = await import("@/lib/content/roots");
    const previous = process.env.ZN_FIXTURE_SITE;
    try {
      delete process.env.ZN_FIXTURE_SITE;
      expect(resolveContentRoots(root).realSitePublicGames).toEqual([]);
      process.env.ZN_FIXTURE_SITE = "publishing";
      expect(resolveContentRoots(root).realSitePublicGames).toContain("blockmates");
    } finally {
      if (previous === undefined) delete process.env.ZN_FIXTURE_SITE;
      else process.env.ZN_FIXTURE_SITE = previous;
    }
  });

  it("still reports an unknown game media folder that is not in the ignore list", () => {
    const fx = createFixture();
    try {
      fs.mkdirSync(path.join(fx.publicDir, "games/unknown-game"), { recursive: true });
      fs.writeFileSync(path.join(fx.publicDir, "games/unknown-game/a.png"), "x");
      const messages = (ignore: string[]) =>
        failing(
          loadContent({
            contentDir: fx.contentDir,
            publicDir: fx.publicDir,
            projectRoot: fx.root,
            ignorePublicGameFolders: ignore,
          }),
        ).map((i) => i.message);
      expect(messages([]).join("\n")).toMatch(/Media in public\/ for a draft or unknown game/);
      expect(messages(["unknown-game"])).toEqual([]);
    } finally {
      fx.cleanup();
    }
  });
});
