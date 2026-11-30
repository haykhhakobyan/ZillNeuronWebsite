import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  renderJsonSchema,
  schemaDefinitions,
  staleJsonSchemas,
  vscodeSchemaMappings,
} from "@/lib/content/json-schemas";
import { gameFile } from "@/lib/content/schemas";
import { createGameFromTemplate } from "@/lib/content/scaffold";
import { createFixture, failing, type Fixture } from "../support/content-fixture";

const root = process.cwd();

describe("generated JSON Schemas", () => {
  it("are committed and in sync with the Zod source", () => {
    expect(staleJsonSchemas(root)).toEqual([]);
  });

  it("expose enums, required fields, descriptions and reject unknown properties", () => {
    const game = JSON.parse(renderJsonSchema(schemaDefinitions[0]!)) as {
      required: string[];
      additionalProperties: boolean;
      properties: Record<string, { enum?: string[]; description?: string }>;
    };
    expect(game.required).toEqual(expect.arrayContaining(["internalId", "slug", "lifecycle", "publication"]));
    expect(game.additionalProperties).toBe(false);
    expect(game.properties.publication?.enum).toEqual(["draft", "published", "unpublished"]);
    expect(game.properties.internalId?.description).toMatch(/Never change/);
    expect(game.properties).toHaveProperty("$schema");
  });

  it("detect a stale schema", () => {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), "zn-schema-"));
    fs.cpSync(path.join(root, "schemas"), path.join(temp, "schemas"), { recursive: true });
    fs.writeFileSync(path.join(temp, "schemas/content/game.schema.json"), "{}\n");
    expect(staleJsonSchemas(temp)).toEqual(["schemas/content/game.schema.json"]);
    fs.rmSync(temp, { recursive: true, force: true });
  });

  it("are mapped for VS Code, and every content JSON file points to its schema", () => {
    const settings = fs.readFileSync(path.join(root, ".vscode/settings.json"), "utf8");
    for (const mapping of vscodeSchemaMappings()) expect(settings).toContain(mapping.url);
    for (const file of [
      "content/games/blockmates/game.json",
      "content/settings/site.json",
      "content/company/home.json",
    ]) {
      const ref = (JSON.parse(fs.readFileSync(path.join(root, file), "utf8")) as { $schema?: string })
        .$schema;
      expect(ref, file).toBeDefined();
      expect(fs.existsSync(path.resolve(path.dirname(path.join(root, file)), ref ?? ""))).toBe(true);
    }
  });
});

describe("new game template", () => {
  it("is a valid, unpublished draft with no store links or approved legal text", () => {
    const template = JSON.parse(fs.readFileSync(path.join(root, "templates/game/game.json"), "utf8"));
    const parsed = gameFile.parse(template);
    expect(parsed.publication).toBe("draft");
    expect(parsed.featured).toBe(false);
    expect(parsed.releaseDate).toBeUndefined();
    expect(parsed.platforms.every((p) => p.storeUrl === undefined && p.status === "hidden")).toBe(true);
    for (const file of ["privacy.md", "terms.md", "support.md", "delete-account.md"]) {
      const text = fs.readFileSync(path.join(root, "templates/game", file), "utf8");
      expect(text).toMatch(/^status: placeholder$/m);
      expect(text.split("---")[2]?.trim()).toBe("");
    }
  });

  it("is outside game discovery (never built)", () => {
    expect(fs.existsSync(path.join(root, "content/games/new-game"))).toBe(false);
    expect(
      path.relative(path.join(root, "content"), path.join(root, "templates/game")).startsWith(".."),
    ).toBe(true);
  });
});

describe("pnpm content:new-game", () => {
  let fx: Fixture;
  beforeEach(() => {
    fx = createFixture();
    fs.cpSync(path.join(root, "templates"), path.join(fx.root, "templates"), { recursive: true });
  });
  afterEach(() => fx.cleanup());
  const create = (slug: string, title?: string) =>
    createGameFromTemplate({ projectRoot: fx.root, contentDir: fx.contentDir, slug, title });

  it("creates a draft that validates with notices only", () => {
    expect(create("fresh-game").ok).toBe(true);
    const result = fx.load();
    expect(failing(result)).toEqual([]);
    expect(result.repository?.games.find((e) => e.game.slug === "fresh-game")?.game.publication).toBe(
      "draft",
    );
  });

  it.each(["Fresh", "fresh_game", "upcoming", "admin", "new-game", "a", "../escape", "x/y"])(
    "rejects slug %j",
    (slug) => {
      expect(create(slug).ok).toBe(false);
    },
  );

  it("refuses existing folders, including different letter case, and never overwrites", () => {
    const before = fs.readFileSync(path.join(fx.contentDir, "games/test-published/game.json"), "utf8");
    expect(create("test-published")).toMatchObject({ ok: false });
    fs.mkdirSync(path.join(fx.contentDir, "games/Mixed-Case"));
    expect(create("mixed-case")).toMatchObject({ ok: false });
    expect(fs.readFileSync(path.join(fx.contentDir, "games/test-published/game.json"), "utf8")).toBe(before);
  });

  it("writes a title safely as JSON", () => {
    expect(create("quoted-game", 'He said "hi" \\ ok').ok).toBe(true);
    const json = JSON.parse(fs.readFileSync(path.join(fx.contentDir, "games/quoted-game/game.json"), "utf8"));
    expect(json.title).toBe('He said "hi" \\ ok');
    expect(create("bad-title", "line\nbreak").ok).toBe(false);
  });
});
