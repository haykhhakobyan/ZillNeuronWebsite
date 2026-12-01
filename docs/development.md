# Development guide

## Tool versions

| Tool              | Version                                                                                                                                                      | Notes                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| Node.js           | 24 LTS (≥ 24.22.3) recommended; 22.23.5+ supported                                                                                                           | `.nvmrc` = 24; `package.json` engines = `^22.23.5 \|\| ^24.22.3`                                     |
| pnpm              | 12.23.0                                                                                                                                                      | Pinned in `packageManager`                                                                           |
| Next.js           | 16.4.6                                                                                                                                                       | Turbopack (default) for dev and build                                                                |
| React / React DOM | 19.3.1                                                                                                                                                       |                                                                                                      |
| TypeScript        | 6.0.3                                                                                                                                                        | Not 7.x: TS 7 has no JS compiler API; typescript-eslint supports `<6.1`                              |
| Tailwind CSS      | 4.3.5 (`@tailwindcss/postcss`)                                                                                                                               | Standard PostCSS integration                                                                         |
| ESLint            | 9.39.5 + eslint-config-next 16.4.6                                                                                                                           | ESLint 9 is end-of-life upstream, but the Next config's plugins do not yet declare ESLint 10 support |
| Prettier          | 3.10.1                                                                                                                                                       |                                                                                                      |
| Vitest / Vite     | 5.1.2 / 8.4.0                                                                                                                                                |                                                                                                      |
| Playwright        | 1.65.1 (+ @axe-core/playwright 4.14.1)                                                                                                                       |                                                                                                      |
| Content (W03)     | zod 4.6.7, yaml 2.9.1, unified 11.0.5, remark-parse 11.0.0, remark-gfm 4.0.1, react-markdown 10.1.0, server-only 0.0.1; dev: tsx 4.23.15, @types/mdast 4.0.4 | See ADR 0008                                                                                         |

Versions were verified against the npm registry and official docs on 2026-11-30 (W03 additions on 2026-11-30). All are pinned exactly in `package.json`; the lockfile is committed.

## Setup

See the README for Windows installation. Then:

Use Command Prompt or your IDE's terminal (PowerShell is not required):

```bat
pnpm install
pnpm dev
rem then open http://localhost:3000
```

A clean `pnpm install --frozen-lockfile` showed no warnings (verified 2026-11-30 on Linux). The install scripts of `sharp`, `unrs-resolver` and `esbuild` (used by `tsx`) are intentionally not run (`pnpm-workspace.yaml` → `allowBuilds`); both ship prebuilt platform binaries. If pnpm mentions skipped build scripts on Windows, that is expected.

`next dev` keeps a managed block in `AGENTS.md` (pointer to version-matched Next.js docs). Commit it as-is.

## Commands

| Command                             | Purpose                                                                                 |
| ----------------------------------- | --------------------------------------------------------------------------------------- |
| `pnpm dev`                          | Dev server, port 3000                                                                   |
| `pnpm content:validate`             | Validate `content/` and `public/` (exit 1 on blocking issues)                           |
| `pnpm content:validate:release`     | Stricter launch-readiness check (fails until W07–W10 work and owner approvals are done) |
| `pnpm content:schema`               | Regenerate `schemas/content/*.schema.json` from the Zod schemas                         |
| `pnpm content:new-game <slug>`      | Create a draft game from `templates/game/`                                              |
| `pnpm build` / `pnpm start`         | Validate → production build → leak check / serve it                                     |
| `pnpm content:check-build`          | Scan `.next/` for draft, placeholder or unverified text                                 |
| `pnpm typecheck`                    | `tsc --noEmit` (strict, `noUncheckedIndexedAccess`)                                     |
| `pnpm lint`                         | ESLint                                                                                  |
| `pnpm format` / `pnpm format:check` | Prettier write / verify                                                                 |
| `pnpm test` / `pnpm test:watch`     | Vitest unit tests                                                                       |
| `pnpm test:e2e`                     | Playwright + axe against a production build on port 3100                                |
| `pnpm check`                        | typecheck → lint → format → content → unit → build (CI)                                 |

## Code organization

```
content/                 website content — JSON + Markdown (docs/content-management.md)
scripts/                 validate-content, check-build-output, generate-content-schemas, new-game (run with tsx)
schemas/content/         generated JSON Schemas (do not edit; Prettier-ignored)
templates/game/          new-game template (outside discovery)
src/app/(site)/          routes (Server Components); layout.tsx is the public root layout
src/components/layout/   PageHeader, Container, Section, SiteHeader, SiteFooter, navigation, SkipLink, BrandLogo, ReadingLayout, PrototypeNotice, DraftPreviewNotice
src/components/ui/       LinkCard, Notice, Button/ButtonLink, TextLink, SectionHeading, StatusBadge, Card, ResponsiveImage, AssetPlaceholder, icons
src/components/game/     GameGrid, GameCard, GameSpotlight, GameHero, GameplaySection, GameStatus, PlatformBadges, FeaturedGames, UpcomingGames, GameFeatureSection, GameDescriptionSection, GameFaqSection, ScreenshotGallery (client), GameResourceLinks
src/components/blocks/   HomeHero, AboutIntro, SupportDirectory, PlaceholderPage, ResourceDocumentView
src/components/content/  Markdown (safe renderer for validated Markdown)
src/lib/content/         file-based provider: schemas, markdown, url-rules, load (validation + discovery), public-access, issues, redirect-file, roots, release, repository-checks, json-schemas, scaffold
src/lib/data/            public data boundary (server-only): content.ts, games.ts, site.ts; visibility.ts (rules)
src/lib/pages/           shared route logic (game resource routes)
src/lib/config/          brand constants, navigation helpers, routes, reserved slugs, env flags, brand assets, contrast pairs
src/lib/utilities/       metadata, media (aspect ratio helpers), contrast, CSS token parser, cx
src/styles/, src/themes/ tokens, themes, fonts, theme registry
src/types/content.ts     storage-independent domain model
tests/unit               Vitest (fixtures built by tests/support/content-fixture.ts)
tests/e2e                Playwright + axe against the real site (port 3100)
tests/e2e-publishing     Playwright against the publishing fixture site (port 3101)
tests/fixtures/sites/    fixture content for ZN_FIXTURE_SITE builds (fictional TEST games)
```

## Naming conventions

- Components: `PascalCase.tsx`, named exports, props interface `XxxProps`.
- Modules and utilities: `kebab-case.ts` or `camelCase` exports; tests `*.test.ts` (unit) and `*.spec.ts` (e2e).
- Routes follow URL names in lowercase with hyphens (`delete-account`).
- CSS custom properties: `--zn-*` (brand: `--zn-brand-*`, semantic: `--zn-color-*`, game: `--zn-game-*`). Tailwind utilities expose semantic names (`bg-surface`, `text-text-muted`, `text-h2`).
- Game identifiers: `internalId` (immutable, code/cache) and `slug` (URL, validated against reserved words).

## Rules of thumb

- Server Components by default. Client Components only for interactivity (current ones: `NavLink`, `GamesMenu`, `MobileNav`).
- No new runtime dependency without a written reason (ADR when it matters).
- No hard-coded colors or sizes in components — use tokens.
- Content is passed into components; never hard-code game-specific copy inside reusable components.
- Pages read content only through `src/lib/data/*`; never import `src/lib/content/load.ts` or read `content/` from a page or component.
- Images: `ResponsiveImage` (fixed aspect frame, no distortion, placeholder when missing).

## Validation procedure

- During work: `pnpm typecheck && pnpm lint && pnpm test` (and `pnpm content:validate` after content edits).
- Before handing over a milestone: `pnpm check` and `pnpm test:e2e`, plus a manual keyboard pass (header, Games menu, mobile menu, skip link) and a visual check at 320/390/768/1024/1440/1920 px.
- Report what was actually executed; never mark unexecuted checks as passed. Distinguish the cloud workspace from the owner's Windows machine.

## Environment variables

None are required. Optional flags (see `.env.example`): `ZN_ALLOW_INDEXING`, `ZN_ENABLE_DEV_ROUTES`, `ZN_HIDE_PROTOTYPE_NOTICE`, `ZN_PREVIEW_DRAFTS` (local draft preview, `pnpm dev` only). Tests only: `ZN_FIXTURE_SITE=publishing` (set automatically by `pnpm test:e2e`; never on a deployment).

**First `pnpm test:e2e` on a new machine (including Windows):** Playwright needs its own Chromium build. Run once, in Command Prompt in the project folder: `pnpm exec playwright install chromium` (a per-user download into `%LOCALAPPDATA%\ms-playwright`, no administrator rights, no system-wide install). Without it every browser test fails with "Executable doesn't exist … chrome-headless-shell.exe" — this is what happened on the owner's PC after W04. Alternatively point `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` at an installed Chrome.

`pnpm test:e2e` builds two production sites in parallel (`.next/` and `.next-fixture/`). Next.js rewrites `next-env.d.ts` on every build or dev start, so after the tests it may reference `.next-fixture/types`; running `pnpm dev` or `pnpm build` restores it. The file is git-ignored. Put local overrides in `.env.local` (git-ignored). Any future secret is server-only and validated in `src/lib/config/env.ts`.

## Git

- Default branch `main`. Line endings normalized to LF (`.gitattributes`).
- Never commit `.env*` (except `.env.example`), keys, tokens, Unity credentials, private testing links, confidential media or unannounced project material. The `Claude outputs/` folder (planning reports) is git-ignored.

## W06 notes

- Template components can be unit-tested by rendering them to static HTML (`react-dom/server` `renderToStaticMarkup` + `createElement`, see `tests/unit/game-page-template.test.ts`) with fixture `Game` objects — no fixture media files are needed.
- Browser tests for the game page: `tests/e2e/game-page.spec.ts` (hero, gallery strip and viewer, metadata, corporate integration, six widths). Lazy gallery images load only when scrolled into view horizontally; tests and capture scripts scroll the strip first.
- Lighthouse is not a dependency; W06 ran 12.8.2 from a folder outside the project (median of three runs per page).
