import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { baseGame, createFixture, failing, issueLines, type Fixture } from "../support/content-fixture";

let fx: Fixture;
beforeEach(() => {
  fx = createFixture();
});
afterEach(() => fx.cleanup());

const setGame = (overrides: Record<string, unknown>) =>
  fx.write(
    "content/games/test-published/game.json",
    baseGame("test-published", { accountDeletionApplicable: true, ...overrides }),
  );
const setRedirects = (redirects: unknown[]) => fx.write("content/settings/redirects.json", { redirects });

describe("permanent URL safeguards", () => {
  it("allows unpublishing or archiving a game without breaking its permanent URLs", () => {
    setGame({ publication: "unpublished" });
    expect(failing(fx.load())).toEqual([]);
    setGame({ archived: true });
    expect(failing(fx.load())).toEqual([]);
  });

  it("fails when a game with a registered permanent URL is turned back into a draft", () => {
    setGame({ publication: "draft" });
    expect(issueLines(fx.load()).join("\n")).toMatch(
      /Permanent URL "\/games\/test-published\/privacy" would stop working/,
    );
  });

  it("does not accept the website-wide policy as a replacement for a game's legal URL (W04-R01)", () => {
    setGame({ publication: "draft" });
    setRedirects([{ source: "/games/test-published/privacy", destination: "/privacy", permanent: true }]);
    expect(issueLines(fx.load()).join("\n")).toMatch(/shared company document may cover a game only/);
  });

  it("refuses to drop account deletion while delete-account.md exists", () => {
    setGame({ accountDeletionApplicable: false });
    expect(issueLines(fx.load()).join("\n")).toMatch(
      /delete-account.md exists but accountDeletionApplicable is false/,
    );
  });

  it("cannot remove legal/support links through feature flags (no such flag exists)", () => {
    const flags = fx.readJson("content/settings/features.json");
    fx.write("content/settings/features.json", { ...flags, legalLinks: false });
    expect(issueLines(fx.load()).join("\n")).toMatch(/Unknown field\(s\): legalLinks/);
  });
});

describe("redirect validation", () => {
  it("detects loops", () => {
    setRedirects([
      { source: "/old-a", destination: "/old-b", permanent: true },
      { source: "/old-b", destination: "/old-a", permanent: true },
    ]);
    expect(issueLines(fx.load()).join("\n")).toMatch(/Redirect loop/);
  });

  it("detects self-redirects, duplicates, collisions and unknown destinations", () => {
    setRedirects([
      { source: "/old", destination: "/old", permanent: true },
      { source: "/old", destination: "/games", permanent: true },
      { source: "/about", destination: "/games", permanent: true },
      { source: "/gone", destination: "/does-not-exist", permanent: true },
    ]);
    const text = issueLines(fx.load()).join("\n");
    expect(text).toMatch(/Redirect loop/);
    expect(text).toMatch(/redirected twice/);
    expect(text).toMatch(/is an existing page/);
    expect(text).toMatch(/does not lead to a public page/);
  });

  it("rejects external, unsafe and reserved redirect paths", () => {
    setRedirects([{ source: "/x", destination: "https://evil.example", permanent: true }]);
    expect(failing(fx.load()).length).toBeGreaterThan(0);
    setRedirects([{ source: "/api/x", destination: "/games", permanent: true }]);
    expect(issueLines(fx.load()).join("\n")).toMatch(/reserved path/);
  });

  it("warns about redirect chains and accepts a slug rename", () => {
    setRedirects([
      { source: "/games/old-name", destination: "/games/older", permanent: true },
      { source: "/games/older", destination: "/games/test-published", permanent: true },
    ]);
    const result = fx.load();
    expect(failing(result)).toEqual([]);
    expect(result.issues).toContainEqual(
      expect.objectContaining({ severity: "warning", field: "redirects[0].destination" }),
    );
  });
});

describe("link validation", () => {
  it("rejects navigation links to pages that do not exist or are drafts", () => {
    fx.write("content/settings/navigation.json", {
      main: [{ label: "Draft", href: "/games/test-draft" }],
      footer: [{ label: "Typo", href: "/abuot" }],
    });
    const text = issueLines(fx.load()).join("\n");
    expect(text).toMatch(/"\/games\/test-draft" does not point to a public page/);
    expect(text).toMatch(/"\/abuot" does not point to a public page/);
  });

  it("accepts in-page anchors on existing pages", () => {
    fx.write("content/settings/navigation.json", {
      main: [{ label: "Available", href: "/games#available" }],
      footer: [],
    });
    expect(failing(fx.load())).toEqual([]);
  });
});
