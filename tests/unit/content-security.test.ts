import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createPublicContentAccess } from "@/lib/content/public-access";
import { loadContent } from "@/lib/content/load";
import type { ContentRepository } from "@/lib/content/load";
import { baseGame, createFixture, failing, issueLines, type Fixture } from "../support/content-fixture";

let fx: Fixture;
beforeEach(() => {
  fx = createFixture();
});
afterEach(() => fx.cleanup());

const image = (src: string) => ({ src, width: 512, height: 512, alt: "Icon" });

describe("confidential media in public/", () => {
  it("fails when public/ contains media for a draft game", () => {
    fx.write("public/games/test-draft/key-art.png", "x");
    expect(issueLines(fx.load()).join("\n")).toMatch(/Media in public\/ for a draft or unknown game/);
  });

  it("fails when public/ contains media for an unknown (unannounced) project", () => {
    fx.write("public/games/unannounced-project/teaser.png", "x");
    expect(failing(fx.load()).map((i) => i.file)).toContain("public/games/unannounced-project");
  });

  it("fails when a draft game references public media", () => {
    fx.write(
      "content/games/test-draft/game.json",
      baseGame("test-draft", { publication: "draft", media: { icon: image("/games/test-draft/icon.png") } }),
    );
    expect(issueLines(fx.load()).join("\n")).toMatch(/A draft game references public media/);
  });

  it("blocks publication when referenced media is missing and accepts it once present", () => {
    fx.write(
      "content/games/test-published/game.json",
      baseGame("test-published", {
        accountDeletionApplicable: true,
        media: { icon: image("/games/test-published/icon.png") },
      }),
    );
    expect(fx.load().issues).toContainEqual(
      expect.objectContaining({ severity: "publication-error", field: "media.icon.src" }),
    );
    fx.write("public/games/test-published/icon.png", "x");
    expect(failing(fx.load())).toEqual([]);
  });

  it("rejects media stored in another game's folder", () => {
    fx.write(
      "content/games/test-published/game.json",
      baseGame("test-published", {
        accountDeletionApplicable: true,
        media: { icon: image("/games/other-game/icon.png") },
      }),
    );
    expect(issueLines(fx.load()).join("\n")).toMatch(/must live in this game's folder/);
  });

  it("warns about unreferenced public files", () => {
    fx.write("public/games/test-published/forgotten.png", "x");
    expect(fx.load().issues).toContainEqual(
      expect.objectContaining({ severity: "warning", file: "public/games/test-published/forgotten.png" }),
    );
  });
});

describe("draft and unverified content never reaches the public layer", () => {
  it("discards draft document text at load time", () => {
    const { repository } = fx.load();
    const serialized = JSON.stringify(repository);
    expect(serialized).not.toContain("Confidential draft privacy wording");
    expect(serialized).not.toContain("unverified-press@zillneuron.com");
  });

  it("returns nothing from the draft game through every public method", () => {
    const { repository } = fx.load();
    const content = createPublicContentAccess(repository as ContentRepository);
    const everything = JSON.stringify([
      content.listedGames(),
      content.featuredGames(),
      content.upcomingGames(),
      content.availableGames(),
      content.sitemapEntries(),
      content.gameBySlug("test-draft"),
      content.gameShell("test-draft"),
      content.gameResourceRoutes("test-draft"),
    ]);
    expect(everything).not.toContain("Secret Draft Title");
    expect(everything).not.toContain("test-draft");
  });
});

describe("path traversal", () => {
  it.each([
    "../settings",
    "..%2F..%2Fetc",
    "test-published/../test-draft",
    "test-draft\u0000",
    "TEST-DRAFT",
    "/etc/passwd",
    "con",
    "test-published.json",
  ])("resolves nothing for %j", (slug) => {
    const { repository } = fx.load();
    const content = createPublicContentAccess(repository as ContentRepository);
    expect(content.gameBySlug(slug)).toBeNull();
    expect(content.gameShell(slug)).toBeNull();
    expect(content.gameDocument(slug, "privacy-policy")).toBeNull();
  });

  it("never builds file paths from slugs: lookups are in-memory after discovery", () => {
    const { repository } = fx.load();
    const content = createPublicContentAccess(repository as ContentRepository);
    fx.cleanup(); // files are gone; resolution must still work from memory
    expect(content.gameBySlug("test-published")?.slug).toBe("test-published");
  });

  it("does not read outside the content directory", () => {
    const result = loadContent({
      contentDir: path.join(fx.root, "missing"),
      publicDir: fx.publicDir,
      projectRoot: fx.root,
    });
    expect(result.repository).toBeNull();
    expect(result.filesChecked).toEqual([]);
  });
});
