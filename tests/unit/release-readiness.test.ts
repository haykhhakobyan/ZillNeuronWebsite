import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { isFailing } from "@/lib/content/issues";
import { checkReleaseReadiness } from "@/lib/content/release";
import { baseGame, createFixture, document, failing, type Fixture } from "../support/content-fixture";

let fx: Fixture;
beforeEach(() => {
  fx = createFixture();
});
afterEach(() => fx.cleanup());

const blockers = () => checkReleaseReadiness(fx.load(), { fixture: null });
const codes = () => blockers().map((b) => `${b.code} ${b.file}`);

describe("URL continuity versus resource readiness", () => {
  it("a placeholder resource keeps its URL working (build passes) but blocks release", () => {
    expect(failing(fx.load())).toEqual([]);
    expect(codes()).toContain("document-not-approved content/games/test-published/privacy.md");
    expect(codes()).toContain("permanent-url-placeholder content/settings/permanent-routes.json");
  });

  it("an approved document with a contact link clears its blocker", () => {
    fx.write(
      "content/games/test-published/support.md",
      document(
        "support",
        "test-published",
        "approved",
        "Write to [support](mailto:support@zillneuron.com).\n",
      ),
    );
    expect(codes()).not.toContain("document-not-approved content/games/test-published/support.md");
  });

  it("flags approved support and deletion pages that give players no way to act (heuristic)", () => {
    fx.write(
      "content/games/test-published/delete-account.md",
      document("account-deletion", "test-published", "approved", "We take deletion seriously.\n"),
    );
    expect(codes()).toContain("document-without-action content/games/test-published/delete-account.md");
  });

  it("never treats a draft legal text as release-ready", () => {
    fx.write(
      "content/games/test-published/privacy.md",
      document("privacy-policy", "test-published", "draft", "Unapproved wording.\n"),
    );
    expect(codes()).toContain("document-not-approved content/games/test-published/privacy.md");
  });

  it("requires every resource of a public game to be registered as a permanent URL", () => {
    expect(codes()).toContain("unregistered-permanent-url content/settings/permanent-routes.json");
  });

  it("reports placeholder media, unapproved templates, missing brand exports and placeholder pages", () => {
    fx.write(
      "content/games/test-published/game.json",
      baseGame("test-published", {
        accountDeletionApplicable: true,
        appearance: { themePreset: "corporate-dark", sections: ["screenshots"] },
        media: { screenshots: [], placeholderScreenshotCount: 4 },
      }),
    );
    const noBrand = {
      horizontalWithSlogan: null,
      horizontal: null,
      compactHorizontal: null,
      vertical: null,
      symbol: null,
    };
    const all = checkReleaseReadiness(fx.load(), { fixture: null, brand: noBrand })
      .map((i) => `${i.code ?? ""} ${i.file}`)
      .join("\n");
    for (const code of ["missing-game-media", "missing-brand-asset", "placeholder-page"]) {
      expect(all).toContain(code);
    }
    // W06: the game page template is implemented and awaits owner approval (was a prototype).
    expect(all).toContain("page-pending-approval src/lib/config/routes.ts");
  });

  it("upgrades unreferenced public files to release blockers", () => {
    fx.write("public/games/test-published/forgotten.png", "x");
    expect(codes()).toContain("public-unreferenced public/games/test-published/forgotten.png");
  });

  it("refuses a fixture build as release-ready", () => {
    expect(checkReleaseReadiness(fx.load(), { fixture: "publishing" }).map((b) => b.code)).toContain(
      "fixture-site",
    );
  });

  it("only ever produces release-blocker severity, which fails the release check", () => {
    const list = blockers();
    expect(list.every((b) => b.severity === "release-blocker" && isFailing(b))).toBe(true);
  });
});

describe("permanent legal URLs and redirects", () => {
  const permanent = (paths: string[]) =>
    fx.write("content/settings/permanent-routes.json", {
      routes: paths.map((path) => ({
        path,
        reason: "test",
        ...(path.startsWith("/games/test-published/") ? { gameId: "test-published" } : {}),
      })),
    });

  it("stay available when a game is unpublished, archived, discontinued or has no platform left", () => {
    permanent(["/games/test-published/privacy", "/games/test-published/delete-account"]);
    for (const overrides of [
      { publication: "unpublished" },
      { archived: true },
      { lifecycle: "discontinued" },
      { lifecycle: "released", platforms: [{ platform: "android", status: "removed" }] },
    ]) {
      fx.write(
        "content/games/test-published/game.json",
        baseGame("test-published", { accountDeletionApplicable: true, ...overrides }),
      );
      expect(failing(fx.load()), JSON.stringify(overrides)).toEqual([]);
    }
  });

  it("fail validation when the required document is removed", () => {
    permanent(["/games/test-published/privacy"]);
    fx.remove("content/games/test-published/privacy.md");
    expect(failing(fx.load()).length).toBeGreaterThan(0);
  });

  it("cannot be satisfied by an unrelated redirect", () => {
    permanent(["/games/test-published/privacy"]);
    fx.write(
      "content/games/test-published/game.json",
      baseGame("test-published", { publication: "draft", accountDeletionApplicable: true }),
    );
    fx.write("content/settings/redirects.json", {
      redirects: [{ source: "/games/test-published/privacy", destination: "/games", permanent: true }],
    });
    expect(
      failing(fx.load())
        .map((i) => i.message)
        .join("\n"),
    ).toMatch(/not an equivalent privacy resource/);
    // W04-R01: the website-wide policy does not automatically cover a game.
    fx.write("content/settings/redirects.json", {
      redirects: [{ source: "/games/test-published/privacy", destination: "/privacy", permanent: true }],
    });
    expect(
      failing(fx.load())
        .map((i) => i.message)
        .join("\n"),
    ).toMatch(/redirected to the website-wide "\/privacy"/);
  });

  it("do not allow an account-deletion URL to be redirected to a site page", () => {
    permanent(["/games/test-published/delete-account"]);
    fx.write(
      "content/games/test-published/game.json",
      baseGame("test-published", { publication: "draft", accountDeletionApplicable: true }),
    );
    fx.write("content/settings/redirects.json", {
      redirects: [
        { source: "/games/test-published/delete-account", destination: "/support", permanent: true },
      ],
    });
    expect(
      failing(fx.load())
        .map((i) => i.message)
        .join("\n"),
    ).toMatch(/redirected to the website-wide "\/support"/);
  });
});

describe("validation of field combinations", () => {
  const issuesFor = (overrides: Record<string, unknown>) => {
    fx.write(
      "content/games/test-published/game.json",
      baseGame("test-published", { accountDeletionApplicable: true, ...overrides }),
    );
    return fx.load().issues.filter((i) => i.file.endsWith("test-published/game.json"));
  };

  it("warns (never blocks) when featured has no effect", () => {
    const issues = issuesFor({ featured: true, archived: true });
    expect(issues).toContainEqual(expect.objectContaining({ severity: "warning", field: "featured" }));
    expect(issues.filter(isFailing)).toEqual([]);
  });

  it("warns about a discontinued game that is still live", () => {
    const issues = issuesFor({
      lifecycle: "discontinued",
      platforms: [
        {
          platform: "android",
          status: "live",
          storeUrl: "https://play.google.com/store/apps/details?id=com.a.b",
          storeUrlConfirmed: true,
        },
      ],
    });
    expect(issues).toContainEqual(
      expect.objectContaining({ severity: "warning", field: "platforms[0].status" }),
    );
  });

  it("allows business decisions such as returning a released game to development", () => {
    expect(issuesFor({ lifecycle: "in-development" }).filter(isFailing)).toEqual([]);
    expect(issuesFor({ lifecycle: "coming-soon", releaseDate: "2020-01-01" })).toContainEqual(
      expect.objectContaining({ field: "releaseDate", severity: "warning" }),
    );
  });

  it("warns when two published games share a display order", () => {
    fx.write("content/games/test-second/game.json", baseGame("test-second", { displayOrder: 1 }));
    for (const f of ["privacy", "terms", "support"]) {
      fx.write(
        `content/games/test-second/${f}.md`,
        document(
          f === "privacy" ? "privacy-policy" : f === "terms" ? "terms-of-use" : "support",
          "test-second",
        ),
      );
    }
    expect(fx.load().issues).toContainEqual(
      expect.objectContaining({ field: "displayOrder", severity: "warning" }),
    );
  });

  it("blocks publication while template placeholders remain", () => {
    const issues = issuesFor({ shortDescription: "REPLACE: describe the game" });
    expect(issues).toContainEqual(
      expect.objectContaining({ severity: "publication-error", field: "shortDescription" }),
    );
  });
});
