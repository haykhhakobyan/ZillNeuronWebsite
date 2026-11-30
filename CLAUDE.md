# CLAUDE.md — ZillNeuron.Website

Project instructions for Claude and other AI coding assistants. Read this before changing anything.

## Purpose

Official website of **ZillNeuron** (independent game studio, `zillneuron.com`). It presents the studio and its games (first and only announced: _Blockmates: Logic Puzzle_) and hosts permanent per-game privacy/terms/support/account-deletion pages used by app stores. **Content is managed as files in Git** — there is no CMS, database or admin panel.

## Milestones and current status

Delivery is milestone-based; **each milestone needs explicit owner approval before the next starts.** Roadmap: `docs/roadmap.md`.

- W01 Architecture — approved · W02 Foundation & design system — delivered (visual approval pending) · W03 File-based content — conditionally accepted
- **W04 Data-driven game publishing — current**
- W05 Public company pages · W06 Reusable game pages & Blockmates · W07 Legal, support & account deletion · W08 Quality, security, performance & SEO · W09 Hosting, domain & business email · W10 Final end-to-end validation

## Architecture — do not change without owner approval

- One **Next.js 16 App Router** app, TypeScript strict, React Server Components by default.
- **Content = JSON + ordinary Markdown in `content/`**, validated with Zod + remark (ADR 0007, 0008). Static media in `public/`.
- **No database, no CMS, no admin panel, no login, no content write API, no player accounts/statistics/purchases/tickets.** Never add any of these (Payload, Sanity, Strapi, Directus, Keystatic, Decap, Postgres/Neon, SQLite, Mongo, Redis, Firebase, Supabase …) without explicit owner approval and a new ADR.
- Pages are pre-rendered at build; content changes ship as a deployment. Cache Components and partial prefetching stay disabled.
- **Vercel Pro**, **Cloudflare DNS**, a real business mailbox with aliases, **Resend** only if transactional mail is needed.
- **Tailwind CSS v4 + CSS custom-property tokens**; custom components (no UI kit). **pnpm**, Vitest, Playwright, axe-core.
- TypeScript stays on **6.0.x**, ESLint on **9.x** (see ADR 0006).

## Repository map

- `content/` — all content. `settings/` (site, navigation, features, redirects, permanent-routes), `company/` (home, about, support, contact, website privacy/terms), `games/<slug>/` (game.json + legal/support Markdown; discovered automatically).
- `src/lib/content/` — the file-based provider: `schemas.ts` (file formats), `markdown.ts` (frontmatter + Markdown safety), `url-rules.ts`, `load.ts` (discovery, validation, cross-checks, mapping), `public-access.ts` (public-safe projections), `issues.ts`, `redirect-file.ts` (also used by `next.config.ts`).
- `src/lib/data/` — the **only** data boundary for pages (`games.ts`, `site.ts`, `content.ts`; `server-only`). `visibility.ts` holds all visibility rules.
- `src/types/content.ts` — storage-independent domain model.
- `src/lib/config/` — code-defined brand constants (`site.ts`), mandatory footer links (`navigation.ts`), routes + readiness, reserved slugs, env flags, brand asset manifest, contrast pairs.
- `src/app/(site)/` — public routes, own root layout (no `src/app/layout.tsx`). `[...missing]` → branded 404.
- `scripts/` — `validate-content.ts` (`--release` for launch readiness), `check-build-output.ts`, `generate-content-schemas.ts`, `new-game.ts`.
- `schemas/content/` — JSON Schemas GENERATED from `src/lib/content/schemas.ts` (`pnpm content:schema`); never edit by hand. `templates/game/` — new-game template (outside discovery).
- `tests/fixtures/sites/publishing/` — fictional TEST games for `ZN_FIXTURE_SITE=publishing` browser tests (`tests/e2e-publishing/`). Never set that variable on a deployment.
- `confidential/`, `private-assets/` — local-only, git-ignored, never deployed. Never read from them in code and never copy from them into `content/` or `public/`.
- `src/styles/`, `src/themes/presets.ts`, `public/brand/` (approved logo exports only).

## Content rules (strict)

- Pages and components **never read files**; they call `src/lib/data/*`. Never pass unfiltered collections to Client Components.
- **Never build a filesystem path from a URL parameter.** Resolve slugs against the validated, discovered entries.
- Visibility logic lives only in `src/lib/data/visibility.ts`. Lifecycle ≠ publication ≠ archived ≠ platform status. Store actions need `live` + URL + `storeUrlConfirmed` and a non-discontinued game. Docs: `docs/game-publishing.md`.
- After changing `src/lib/content/schemas.ts`, run `pnpm content:schema` (validation fails while generated schemas are stale).
- `pnpm build` is the only supported build (validate → next build → output check). Release readiness (`pnpm content:validate:release`) is expected to fail until W05–W07; do not "fix" it by weakening checks.
- Legal/support routes must not depend on the promotional page being published (game layout uses the game _shell_).
- Markdown is ordinary Markdown + GFM: **no MDX, raw HTML, images, iframes or unsafe URL schemes**.
- `public/` may contain only publicly intended media. No confidential screenshots or unannounced artwork — a private repository is not confidentiality.
- **Do not announce unannounced projects** (e.g. Corners) and do not add fictional public games. Test games exist only as fixtures in `tests/support/content-fixture.ts`.
- Do not publish invented legal text; documents stay `placeholder` until the owner supplies approved text.
- Only owner-verified contact addresses may be marked `verified`.
- Feature flags may never disable legal, support or account-deletion resources.
- Do not enable production indexing (`ZN_ALLOW_INDEXING`) before launch.

## Next.js documentation

This Next.js version differs from older training data. `AGENTS.md` (maintained by `next dev`) points to the version-matched docs in `node_modules/next/dist/docs/` — read the relevant guide before using an unfamiliar API.

## Commands

`pnpm dev` · `pnpm content:validate` · `pnpm content:validate:release` · `pnpm content:schema` · `pnpm content:new-game <slug>` · `pnpm build` (validate → build → output check) · `pnpm start` · `pnpm typecheck` · `pnpm lint` · `pnpm format` · `pnpm format:check` · `pnpm test` · `pnpm test:e2e` · `pnpm check`

The owner prefers **Command Prompt or IDE operations** over PowerShell. Do not change Windows execution policies or install system-wide software without authorization.

## Conventions

- Components: PascalCase files, named exports, typed props, Server Components unless browser APIs/state are required.
- Import alias `@/*` → `src/*` (except `src/lib/content/redirect-file.ts` and `url-rules.ts`, which `next.config.ts` imports — relative imports only there). US English.
- Style only with tokens. No raw hex in components. Default Tailwind colors/fonts/sizes are disabled.
- Content stays out of components: pass data in as props.
- Every interactive control: keyboard operable, visible focus, ≥44×44 px target, accessible name. Never use color alone to convey status. Respect `prefers-reduced-motion`.

## Brand rules (strict)

- Name **ZillNeuron** (exact case). Slogan **"Built to Play. Designed to Think."** (exact). Both are code constants, not content.
- Approved colors: Deep Black `#101820`, Neural Slate `#263746`, Electric Teal `#00C9B7`, Soft White `#F5F7FA`.
- **Never generate, redraw, approximate, recolor, rotate, stretch or animate the logo.** Use only owner-supplied exports registered in `src/lib/config/brand-assets.ts`. Missing → labeled placeholder.
- Electric Teal fails contrast on light backgrounds; use Teal Ink `#007A70` there.
- Do not invent company information, history, team, awards, legal entity details, ratings, downloads, prices, release dates, store links or private testing links. The company is not registered yet (planned January 2027).
- Do not generate game icons, logos, artwork or fake screenshots.

## Security requirements

See `docs/security.md`. Highlights: no secrets in Git (`.env*` except `.env.example`), server secrets never `NEXT_PUBLIC_`, safe parsing and URLs, drafts never rendered or shipped, no public draft preview, confidential media never in `public/`, permanent legal/support URLs protected, MFA on GitHub, Vercel, Cloudflare, registrar and email accounts. Robots/noindex are not access control.

## Working rules for AI sessions

- Review existing code and docs before modifying anything; follow established patterns.
- Preserve the approved architecture, visuals and branding. Document any unavoidable visible change.
- Avoid unnecessary dependencies, abstractions and infrastructure (no DI containers, plugin systems or simulated CMS). Justify any new dependency.
- Never expose credentials. Never modify unrelated projects (Blockmates Unity project, Corners, BookStore, etc.).
- Do not delete history, reset unrelated changes, force-push, push or create remotes without authorization.
- Respect milestone boundaries; do not start the next milestone without owner approval.
- Run meaningful validation (`pnpm check`, plus `pnpm test:e2e` at milestone end) and report honestly, including anything not executed.
