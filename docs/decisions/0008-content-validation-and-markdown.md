# ADR 0008 — Content validation and Markdown dependencies

- **Status:** Accepted (W03)
- **Date:** 2026-11-30
- **Context:** [ADR 0007](0007-file-based-content-no-cms-no-database.md) moves all content into JSON and Markdown files. Those files are edited by hand, so they must be validated before anything is built or deployed, and Markdown must be rendered safely.

## Decision

| Package                    | Version (exact) | License | Purpose                                                                                        | Where it runs                                                                          |
| -------------------------- | --------------- | ------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `zod`                      | 4.6.7           | MIT     | Strict schemas for every content file (unknown keys rejected), precise field paths for errors  | `pnpm content:validate`, build, server (on-demand 404 layout); never in client bundles |
| `yaml`                     | 2.9.1           | ISC     | Markdown frontmatter (YAML 1.2 core schema; aliases and duplicate keys rejected)               | Validation, build, server                                                              |
| `unified` + `remark-parse` | 11.0.5 / 11.0.0 | MIT     | Markdown → AST, to reject raw HTML, images, unsafe links and `#` headings before rendering     | Validation, build, server                                                              |
| `remark-gfm`               | 4.0.1           | MIT     | GitHub-flavoured Markdown (tables, strikethrough, autolinks)                                   | Validation and rendering                                                               |
| `react-markdown`           | 10.1.0          | MIT     | Renders validated Markdown with design-system components; raw HTML skipped, element allow-list | Server Components only (no client JavaScript)                                          |
| `server-only`              | 0.0.1           | MIT     | Build error if the content data layer is ever imported into a Client Component                 | Build-time guard                                                                       |
| `tsx` (dev)                | 4.23.15         | MIT     | Runs the TypeScript validation scripts (`content:validate`, `content:check-build`)             | Local, CI, Vercel build                                                                |
| `@types/mdast` (dev)       | 4.0.4           | MIT     | Types for the Markdown AST                                                                     | Type checking                                                                          |

`unified`, `remark-parse` and `@types/mdast` were already transitive dependencies of `react-markdown`; they are declared directly so imports are explicit (pnpm strict resolution) and versions are pinned.

All are maintained, widely used, have no install scripts that need approval (esbuild, used by tsx, is listed under `allowBuilds: false` in `pnpm-workspace.yaml`; its platform binary is installed as an ordinary optional dependency) and are compatible with Node 22/24, Next.js 16.4 and React 19.3. Verified after the W03 build: none of these libraries appear in `.next/static` client chunks.

## Alternatives considered

- **Hand-written validation** — fewer dependencies but much more code to maintain and weaker error messages.
- **JSON Schema + Ajv** — good for editor auto-completion but awkward for cross-field rules and TypeScript types. Zod 4 can generate JSON Schema later if IDE completion is wanted (W04 candidate).
- **MDX** — rejected: it executes components and expressions, which is unnecessary for owner-written text and widens the attack surface.
- **gray-matter** for frontmatter — older, uses js-yaml with a broader default schema; `yaml` with the core schema is stricter.
- **Content frameworks (Contentlayer, Velite, Keystatic)** — rejected: more moving parts than needed, and Keystatic/Decap are CMSs (ADR 0007).

## Consequences

- Validation runs in three places: `pnpm content:validate` (standalone, CI), before `next build` in `pnpm build`, and inside the build itself (the provider throws on blocking issues), so a direct `next build` also fails on invalid content.
- A post-build check (`pnpm content:check-build`) scans the build output for draft or unverified text.
- Upgrading Zod or the remark packages requires re-running `pnpm check`; Zod 4 issue codes are used in error formatting (`src/lib/content/load.ts`).
