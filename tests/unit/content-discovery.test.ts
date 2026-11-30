import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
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

describe("automatic game discovery", () => {
  it("discovers every game folder and validates the fixture without blocking issues", () => {
    const result = fx.load();
    expect(failing(result)).toEqual([]);
    expect(result.repository?.games.map((e) => e.game.slug)).toEqual(["test-draft", "test-published"]);
  });

  it("picks up a newly added game folder with no code change", () => {
    fx.write("content/games/test-new/game.json", baseGame("test-new", { displayOrder: 3 }));
    for (const [name, text] of Object.entries(gameDocuments("test-new")))
      fx.write(`content/games/test-new/${name}`, text);
    const result = fx.load();
    expect(failing(result)).toEqual([]);
    expect(result.repository?.games.map((e) => e.game.slug)).toContain("test-new");
  });

  it("reports a folder/slug mismatch with file, field and fix", () => {
    fx.write(
      "content/games/test-published/game.json",
      baseGame("test-renamed", { internalId: "test-published", accountDeletionApplicable: true }),
    );
    const issue = fx.load().issues.find((i) => i.field === "slug");
    expect(issue).toMatchObject({
      severity: "error",
      file: "content/games/test-published/game.json",
      entity: "game:test-published",
    });
    expect(issue?.fix).toMatch(/Rename the folder|redirect/);
  });

  it.each(["Test-Caps", "test_underscore", "upcoming", "admin"])("rejects folder name %j", (name) => {
    fx.write(`content/games/${name}/game.json`, baseGame("test-x"));
    expect(issueLines(fx.load()).join("\n")).toMatch(/not a valid game folder name/);
  });

  it("rejects duplicate internal ids", () => {
    fx.write("content/games/test-copy/game.json", baseGame("test-copy", { internalId: "test-published" }));
    for (const [name, text] of Object.entries(gameDocuments("test-published")))
      fx.write(
        `content/games/test-copy/${name}`,
        text.replace("appliesTo: test-published", "appliesTo: test-published"),
      );
    expect(issueLines(fx.load()).join("\n")).toMatch(/internalId "test-published" is already used/);
  });

  it("warns about unknown files in a game folder", () => {
    fx.write("content/games/test-published/features.json", "[]");
    expect(fx.load().issues).toContainEqual(
      expect.objectContaining({ severity: "warning", file: "content/games/test-published/features.json" }),
    );
  });

  it("rejects symbolic links", () => {
    fs.symlinkSync(
      path.join(fx.contentDir, "games/test-published"),
      path.join(fx.contentDir, "games/test-link"),
    );
    expect(issueLines(fx.load()).join("\n")).toMatch(/Symbolic links are not allowed/);
  });

  it("reports invalid JSON with a location and a fix", () => {
    fx.write("content/games/test-published/game.json", '{ "slug": "test-published", }');
    const issue = fx.load().issues.find((i) => i.file.endsWith("test-published/game.json"));
    expect(issue?.message).toMatch(/Invalid JSON.*(line|position)/);
    expect(issue?.fix).toMatch(/trailing comma/);
  });

  it("reports a missing required field by name", () => {
    const game = baseGame("test-published", { accountDeletionApplicable: true });
    delete game.lifecycle;
    fx.write("content/games/test-published/game.json", game);
    expect(fx.load().issues).toContainEqual(
      expect.objectContaining({ field: "lifecycle", message: "Required field is missing." }),
    );
  });
});

describe("incomplete drafts versus publication-blocking issues", () => {
  it("treats a draft without description as a draft notice, not an error", () => {
    fx.write(
      "content/games/test-draft/game.json",
      baseGame("test-draft", { publication: "draft", shortDescription: "", gameplay: "" }),
    );
    const result = fx.load();
    expect(failing(result)).toEqual([]);
    expect(result.issues.filter((i) => i.severity === "draft-incomplete").length).toBeGreaterThanOrEqual(2);
  });

  it("blocks publication of the same incomplete game", () => {
    fx.write(
      "content/games/test-draft/game.json",
      baseGame("test-draft", { publication: "published", shortDescription: "" }),
    );
    expect(fx.load().issues).toContainEqual(
      expect.objectContaining({ severity: "publication-error", field: "shortDescription" }),
    );
  });

  it("requires legal and support documents before a game is public", () => {
    fx.remove("content/games/test-draft/terms.md");
    expect(fx.load().issues).toContainEqual(
      expect.objectContaining({ severity: "draft-incomplete", file: "content/games/test-draft/terms.md" }),
    );
    fx.remove("content/games/test-published/terms.md");
    expect(fx.load().issues).toContainEqual(
      expect.objectContaining({
        severity: "publication-error",
        file: "content/games/test-published/terms.md",
      }),
    );
  });

  it("checks that a document's type and appliesTo match its location", () => {
    fx.write(
      "content/games/test-published/terms.md",
      "---\ntype: privacy-policy\nappliesTo: other-game\ntitle: T\nstatus: placeholder\n---\n",
    );
    const fields = fx
      .load()
      .issues.filter((i) => i.file.endsWith("test-published/terms.md"))
      .map((i) => i.field);
    expect(fields).toEqual(expect.arrayContaining(["type", "appliesTo"]));
  });

  it("requires content and dates for approved documents", () => {
    fx.write(
      "content/games/test-published/support.md",
      "---\ntype: support\nappliesTo: test-published\ntitle: Support\nstatus: approved\neffectiveDate: 2026-01-01\nlastUpdated: 2026-01-01\nversion: '1'\n---\n",
    );
    expect(fx.load().issues).toContainEqual(expect.objectContaining({ severity: "error", field: "body" }));
  });
});
