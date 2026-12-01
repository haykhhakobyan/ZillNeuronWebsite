<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project instructions

Read [`CLAUDE.md`](CLAUDE.md) before changing anything. Key points for any AI agent:

- Content is JSON + Markdown in `content/` (ADR 0007/0008). **No CMS, database, admin panel or login** may be added without explicit owner approval.
- Pages read content only through `src/lib/data/*`; never read files from pages or build file paths from URL input.
- Run `pnpm content:validate` after content changes and `pnpm check` before handing work over. After schema changes run `pnpm content:schema`.
- Games are published through content files only (`docs/game-publishing.md`); never add a page or component for an individual game.
- Never publish invented legal text, unverified contact details, unannounced projects or confidential media.
- Do not mark pages approved: `status: pending-approval` / `readiness: "pending-approval"` / `gamePageReadiness` change only after explicit owner approval (W05, W06).
- Never generate, redraw, crop or recolor game artwork or screenshots; use the supplied files unchanged (W06, `docs/asset-inventory.md`).
