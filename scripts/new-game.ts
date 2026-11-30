/**
 * pnpm content:new-game <slug> [--title "Full title"]
 *
 * Creates content/games/<slug>/ from templates/game/ as a DRAFT. Never
 * overwrites, never publishes, never adds store links or legal text.
 */
import path from "node:path";
import { resolveContentRoots } from "@/lib/content/roots";
import { createGameFromTemplate } from "@/lib/content/scaffold";

const args = process.argv.slice(2);
const titleIndex = args.indexOf("--title");
const title = titleIndex >= 0 ? args[titleIndex + 1] : undefined;
const slug = args.find((arg, i) => !arg.startsWith("--") && i !== titleIndex + 1);

if (!slug) {
  console.error('Usage: pnpm content:new-game <slug> [--title "Full game title"]');
  process.exit(1);
}

const root = path.resolve(import.meta.dirname, "..");
const result = createGameFromTemplate({
  projectRoot: root,
  contentDir: resolveContentRoots(root).contentDir,
  slug,
  title,
});
if (!result.ok) {
  console.error(`Not created: ${result.error}`);
  process.exit(1);
}
console.log(`Created ${result.directory}/ as a DRAFT:`);
for (const file of result.files) console.log(`  ${file}`);
console.log(`
Next steps (docs/game-publishing.md):
  1. Replace every "REPLACE:" value in ${result.directory}/game.json.
  2. Set accountDeletionApplicable (delete delete-account.md if players have no accounts).
  3. pnpm content:validate        (draft notices are expected)
  4. Preview locally: ZN_PREVIEW_DRAFTS=true in .env.local, then pnpm dev
The game stays a draft until you set "publication": "published".`);
