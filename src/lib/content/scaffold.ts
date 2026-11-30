/**
 * Create a new game from templates/game/ — used by `pnpm content:new-game`.
 *
 * Safe by construction: validates the slug (pattern + reserved words), refuses
 * existing folders (case-insensitively, for Windows), never overwrites a file,
 * always creates a DRAFT, never adds store links and never writes legal text
 * (the legal/support files stay placeholders).
 */
import fs from "node:fs";
import path from "node:path";
import { isValidGameSlug } from "@/lib/config/reserved-slugs";
import { SLUG_PATTERN } from "@/lib/content/schemas";

export const TEMPLATE_DIR = path.join("templates", "game");
const TEMPLATE_TOKEN = "new-game";
/** Files copied into the new game folder (README and the optional description stay behind). */
const COPIED = ["game.json", "privacy.md", "terms.md", "support.md", "delete-account.md"] as const;

export interface NewGameOptions {
  projectRoot: string;
  contentDir: string;
  slug: string;
  title?: string;
}

export type NewGameResult = { ok: true; directory: string; files: string[] } | { ok: false; error: string };

export function createGameFromTemplate({
  projectRoot,
  contentDir,
  slug,
  title,
}: NewGameOptions): NewGameResult {
  if (!SLUG_PATTERN.test(slug) || slug.length < 2 || slug.length > 60) {
    return {
      ok: false,
      error: `"${slug}" is not a valid slug. Use lowercase letters, digits and single hyphens, e.g. "my-game".`,
    };
  }
  if (!isValidGameSlug(slug))
    return { ok: false, error: `"${slug}" is reserved for site routes. Choose another slug.` };
  if (slug === TEMPLATE_TOKEN)
    return { ok: false, error: `"${TEMPLATE_TOKEN}" is the template placeholder. Choose the real slug.` };
  if (
    title !== undefined &&
    (title.trim().length === 0 || title.length > 80 || /[\u0000-\u001f]/.test(title))
  ) {
    return { ok: false, error: "The title must be 1–80 characters on one line." };
  }

  const gamesDir = path.join(contentDir, "games");
  const existing = fs.existsSync(gamesDir) ? fs.readdirSync(gamesDir).map((name) => name.toLowerCase()) : [];
  if (existing.includes(slug))
    return { ok: false, error: `content/games/${slug}/ already exists. Nothing was changed.` };

  const templateDir = path.join(projectRoot, TEMPLATE_DIR);
  for (const name of COPIED) {
    if (!fs.existsSync(path.join(templateDir, name)))
      return { ok: false, error: `Template file ${TEMPLATE_DIR}/${name} is missing.` };
  }

  const target = path.join(gamesDir, slug);
  fs.mkdirSync(target, { recursive: false });
  const written: string[] = [];
  for (const name of COPIED) {
    let text = fs.readFileSync(path.join(templateDir, name), "utf8");
    text = text
      .replaceAll(`"${TEMPLATE_TOKEN}"`, JSON.stringify(slug))
      .replace(/^appliesTo: new-game$/m, `appliesTo: ${slug}`);
    if (name === "game.json" && title) {
      text = text.replace('"REPLACE: Full game title"', JSON.stringify(title.trim()));
    }
    const file = path.join(target, name);
    fs.writeFileSync(file, text, { flag: "wx" }); // never overwrite
    written.push(path.relative(projectRoot, file).split(path.sep).join("/"));
  }
  return {
    ok: true,
    directory: path.relative(projectRoot, target).split(path.sep).join("/"),
    files: written,
  };
}
