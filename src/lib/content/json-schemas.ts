/**
 * JSON Schemas for editor assistance, generated from the Zod schemas
 * (the single source of truth) — never written by hand.
 *
 *   pnpm content:schema         regenerate schemas/content/*.schema.json
 *   pnpm content:validate       also fails when the committed schemas are stale
 *
 * JSON Schema cannot express everything the validator checks: cross-field
 * rules (store links only for live platforms, unique platforms …), file-system
 * checks (media exists, folder = slug), cross-file rules (links, redirects,
 * permanent URLs) and publication policies. Editors therefore catch typos,
 * wrong values and missing fields; `pnpm content:validate` remains authoritative.
 */
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { redirectsFileSchema } from "@/lib/content/redirect-file";
import {
  contactFile,
  featuresFile,
  gameFile,
  homeFile,
  navigationFile,
  permanentRoutesFile,
  portfolioFile,
  siteSettingsFile,
} from "@/lib/content/schemas";

export const SCHEMA_DIR = path.join("schemas", "content");

export interface SchemaDefinition {
  /** File name in schemas/content/. */
  name: string;
  title: string;
  schema: z.ZodType;
  /** Content files the schema applies to (globs relative to the project root). */
  fileMatch: string[];
}

export const schemaDefinitions: readonly SchemaDefinition[] = [
  {
    name: "game.schema.json",
    title: "ZillNeuron game (content/games/<slug>/game.json)",
    schema: gameFile,
    fileMatch: ["content/games/*/game.json", "templates/game/game.json"],
  },
  {
    name: "home.schema.json",
    title: "Homepage content",
    schema: homeFile,
    fileMatch: ["content/company/home.json"],
  },
  {
    name: "portfolio.schema.json",
    title: "Games portfolio and Upcoming Games page text",
    schema: portfolioFile,
    fileMatch: ["content/company/portfolio.json"],
  },
  {
    name: "contact.schema.json",
    title: "Contact page",
    schema: contactFile,
    fileMatch: ["content/company/contact.json"],
  },
  {
    name: "site.schema.json",
    title: "Site settings",
    schema: siteSettingsFile,
    fileMatch: ["content/settings/site.json"],
  },
  {
    name: "navigation.schema.json",
    title: "Navigation",
    schema: navigationFile,
    fileMatch: ["content/settings/navigation.json"],
  },
  {
    name: "features.schema.json",
    title: "Feature flags",
    schema: featuresFile,
    fileMatch: ["content/settings/features.json"],
  },
  {
    name: "redirects.schema.json",
    title: "Redirects",
    schema: redirectsFileSchema,
    fileMatch: ["content/settings/redirects.json"],
  },
  {
    name: "permanent-routes.schema.json",
    title: "Permanent URLs",
    schema: permanentRoutesFile,
    fileMatch: ["content/settings/permanent-routes.json"],
  },
];

/** Deterministic JSON text for one schema (LF line endings, trailing newline). */
export function renderJsonSchema(definition: SchemaDefinition): string {
  const generated = z.toJSONSchema(definition.schema, {
    target: "draft-7",
    io: "input",
    unrepresentable: "any",
  }) as Record<string, unknown>;
  const document = {
    $schema: generated.$schema,
    $comment: "GENERATED from src/lib/content/schemas.ts by `pnpm content:schema`. Do not edit by hand.",
    title: definition.title,
    ...Object.fromEntries(Object.entries(generated).filter(([key]) => key !== "$schema")),
  };
  return `${JSON.stringify(document, null, 2)}\n`;
}

/** Write all schemas. Returns the files written (project-relative). */
export function writeJsonSchemas(projectRoot: string): string[] {
  const dir = path.join(projectRoot, SCHEMA_DIR);
  fs.mkdirSync(dir, { recursive: true });
  return schemaDefinitions.map((definition) => {
    fs.writeFileSync(path.join(dir, definition.name), renderJsonSchema(definition));
    return [SCHEMA_DIR, definition.name].join("/").split(path.sep).join("/");
  });
}

/** Schemas that are missing or differ from what the Zod source generates. */
export function staleJsonSchemas(projectRoot: string): string[] {
  return schemaDefinitions
    .filter((definition) => {
      const file = path.join(projectRoot, SCHEMA_DIR, definition.name);
      if (!fs.existsSync(file)) return true;
      return fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n") !== renderJsonSchema(definition);
    })
    .map((definition) => `schemas/content/${definition.name}`);
}

/** VS Code json.schemas mappings (also written to .vscode/settings.json). */
export function vscodeSchemaMappings(): { fileMatch: string[]; url: string }[] {
  return schemaDefinitions.map((d) => ({
    fileMatch: d.fileMatch.map((f) => `**/${f}`),
    url: `./schemas/content/${d.name}`,
  }));
}
