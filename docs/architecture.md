# Architecture

Status legend: **[Implemented — Wxx]** exists in the code now · **[Planned — Wxx]** approved but not built yet.

> **W03 revision.** W01 approved an embedded Payload CMS with Neon PostgreSQL and Cloudflare R2 (ADR 0002). After W02 the owner removed the database and deferred the CMS and admin panel. ADR 0002 is superseded by [ADR 0007](decisions/0007-file-based-content-no-cms-no-database.md). The W01 and W02 reports are historical records and are not rewritten; this document describes the current architecture.

## 1. Current architecture

| Component      | Direction                                                                                                          | Status                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------- |
| Application    | One Next.js 16 App Router application                                                                              | Implemented — W02                |
| Language / UI  | TypeScript strict, React 19 Server Components by default                                                           | Implemented — W02                |
| Styling        | Tailwind CSS v4 + CSS custom-property design tokens                                                                | Implemented — W02                |
| Public UI      | Custom reusable components (no UI kit)                                                                             | Implemented — W02                |
| Content        | JSON + ordinary Markdown files in Git (`content/`), validated with Zod and a safe Markdown parser                  | Implemented — W03                |
| Content access | Storage-independent, public-safe boundary (`src/lib/data/*`) over one file-based provider (`src/lib/content/*`)    | Implemented — W03                |
| Media          | Static files in `public/brand/` and `public/games/<slug>/` (publicly intended media only)                          | Implemented — W03 (conventions)  |
| Rendering      | All content pages pre-rendered at build time; content changes ship as a new deployment                             | Implemented — W03                |
| CMS / admin    | **None.** No CMS, no admin panel, no login (ADR 0007)                                                              | Deferred — owner approval needed |
| Database       | **None** (ADR 0007)                                                                                                | Deferred — owner approval needed |
| Hosting / DNS  | Vercel Pro · Cloudflare DNS                                                                                        | Planned — W09                    |
| Email          | One real business mailbox with aliases (contact@, support@, privacy@); Resend only if transactional mail is needed | Planned — W09                    |
| Testing        | Vitest, Playwright, axe-core; content validation and build-output leak check                                       | Implemented — W02/W03            |

## 2. Single application

One Next.js application and one deployment. The public site lives in `src/app/(site)/` with its own root layout; there is deliberately no `src/app/layout.tsx` (ADR 0003). No `(payload)` group will be added.

```
content/                 all website content (JSON + Markdown), see docs/content-management.md
public/                  publicly intended static media only (brand/, games/<slug>/)
schemas/content/         JSON Schemas generated from the Zod schemas (editor assistance)
templates/game/          new-game template (never discovered or built)
confidential/            LOCAL ONLY, git-ignored: confidential working material (never deployed)
scripts/                 validate-content, check-build-output, generate-content-schemas, new-game
src/
├── app/(site)/          public routes (pages read only from src/lib/data)
├── app/robots.ts, sitemap.ts
├── components/          design-system components; content/Markdown.tsx renders validated Markdown
├── lib/content/         file-based provider: schemas, Markdown safety, loader/validator, public access
├── lib/data/            public data boundary used by pages (server-only)
├── lib/config/          code-defined configuration: brand constants, routes, reserved slugs, env flags
└── types/content.ts     storage-independent domain model
```

Unmatched URLs are handled by `(site)/[...missing]/page.tsx` → branded 404 with a real 404 status.

## 3. Content flow

```
content/*.json, *.md ──► src/lib/content/load.ts ──► ContentRepository (validated, incl. drafts; internal)
                         • Zod schemas (strict)                │
                         • Markdown AST safety                 ▼
                         • discovery of content/games/*   createPublicContentAccess()  ◄── visibility.ts
                         • links, redirects, permanent         │  (filters drafts, hidden platforms,
                           routes, public/ media checks        │   unverified emails; projects data)
                                                               ▼
                                         src/lib/data/{games,site,content}.ts  (server-only, React cache)
                                                               ▼
                                         Server Components / pages (pre-rendered at build)
```

- **Pages never read files.** Only `src/lib/content/load.ts` touches `content/`; only `src/lib/data/*` calls it.
- **File paths are never built from URL input.** Discovery lists `content/games/` once; requests are resolved against the validated in-memory map after slug validation.
- **Drafts never reach rendering.** Draft legal/support text is validated and then discarded by the loader; draft games are filtered by the public access layer; hidden platforms and unverified contact addresses are removed.
- **Caching:** the validated repository is loaded once per server process in production (on every request in `next dev`, so edits show on refresh). There is no runtime revalidation: a content change = commit + deployment.
- **Server traces:** on-demand 404 responses run the shared layout, which loads `content/`; `outputFileTracingIncludes` keeps `content/` available to server functions. These files are server-side only and never served.

## 4. Public routes

| Route                                                            | Source                                                         | State (W05)                              |
| ---------------------------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------- |
| `/`                                                              | `content/company/home.json` + games                            | W05 implemented; awaiting approval       |
| `/games`, `/games/upcoming`                                      | `content/company/portfolio.json` + discovered games            | W05 implemented; awaiting approval       |
| `/games/[slug]`                                                  | `content/games/<slug>/game.json` (+ optional `description.md`) | Pre-rendered for published games only    |
| `/games/[slug]/privacy`, `/terms`, `/support`, `/delete-account` | `content/games/<slug>/*.md`                                    | Placeholders (status `placeholder`); W07 |
| `/about`, `/support`, `/contact`                                 | `content/company/about.md`, `support.md`, `contact.json`       | W05 `pending-approval`; mailbox W09      |
| `/privacy`, `/terms`                                             | `content/company/privacy.md`, `terms.md`                       | Placeholders; W07                        |
| `/dev/design-system`                                             | —                                                              | Development only (404 in production)     |

- Game routes use `dynamicParams = false`: only discovered slugs are pre-rendered; anything else is 404 without running page code.
- `/games/upcoming` is a static segment; system words are reserved slugs (`src/lib/config/reserved-slugs.ts`).
- The game layout resolves a minimal **game shell** that exists whenever the game has any public URL, so legal/support routes keep working when the promotional page is unpublished.

## 5. Visibility model (`src/lib/data/visibility.ts`)

Lifecycle (`in-development`, `coming-soon`, `alpha`, `beta`, `released`, `discontinued`) is independent of publication (`draft`, `published`, `unpublished`), of `archived` and of platform status. Full owner-facing matrix: [game-publishing.md §2](game-publishing.md#2-publication-and-visibility-matrix).

| Rule                     | Definition                                                                                                                   |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Public page              | `publication = published` (lifecycle never publishes)                                                                        |
| Listed                   | public and not archived                                                                                                      |
| Upcoming                 | listed and lifecycle in development / coming soon / alpha / beta                                                             |
| Store action             | platform `live` + store URL + `storeUrlConfirmed`, game `released` (W05: never pre-release or discontinued)                  |
| Available                | listed, `released`, and at least one store action                                                                            |
| Featured                 | listed, `featured`, not discontinued                                                                                         |
| Catalogue ("More Games") | listed but neither upcoming nor available (released without store action, discontinued)                                      |
| Public status label      | "Available now" only with a store action; otherwise "Released" for released games                                            |
| Permanent resource       | document `approved` → always available; otherwise available for any non-draft game (placeholder); draft games expose nothing |
| Ordering                 | `displayOrder`, then title (code-point order), then `internalId` — locale-independent                                        |
| Draft preview            | `next dev` + `ZN_PREVIEW_DRAFTS=true` only; impossible in production builds                                                  |

Validation levels: `pnpm content:validate` (valid to build; run by `pnpm build` and CI) and `pnpm content:validate:release` (ready to launch; expected to fail until W05–W07). See [game-publishing.md §11](game-publishing.md#11-validation-levels).

**Test fixture site.** `ZN_FIXTURE_SITE=publishing` builds the site from `tests/fixtures/sites/publishing/content` (fictional TEST games in every publishing state) into `.next-fixture/` for browser tests. Only existing fixture names are accepted; a fixture build shows a banner and fails the release check. It must never be deployed.

## 6. Security boundaries

- Internet ↔ app: no write endpoints, no authentication, no user input stored. Security headers in `next.config.ts` (CSP planned for W08).
- Content ↔ rendering: strict schemas, safe URL rules, Markdown without HTML/MDX, renderer allow-list (defense in depth).
- Repository ↔ public: `public/` is world-readable; validation forbids media for draft or unknown games there. Drafts in `content/` are never rendered; confidential material must not be committed at all — it lives in the git-ignored `confidential/` folder (also in `.vercelignore` and excluded from tracing) or outside the project.
- Build ↔ deploy: invalid content fails the build; a post-build check fails on draft, unverified or confidential text or files in the output, on missing pre-rendered pages or permanent URLs, on client source maps and on server traces into local-only folders. The supported build command is `pnpm build` (a bare `next build` skips the post-build check).
- Website ↔ game services: no Unity, Play Console or other credentials in this project.
- `robots.txt`/`noindex` reduce indexing but are **not** access control. Indexing is disabled until launch (`ZN_ALLOW_INDEXING`); content cannot enable it.

Full requirements: [docs/security.md](security.md).

## 7. Permanent legal and support URLs

- `/privacy`, `/terms`, `/support` and `/games/{slug}/privacy|terms|support|delete-account` are permanent URLs referenced by apps and app stores, registered in `content/settings/permanent-routes.json`.
- Validation fails if a registered URL would stop resolving (game turned into a draft, document removed, account deletion switched off) unless a redirect to the **same kind of resource** is added.
- URL continuity is not readiness: placeholders keep URLs working, while `pnpm content:validate:release` requires approved documents with a contact or request channel.
- A slug change requires redirects for the page and all sub-routes (process in docs/content-management.md §12).
- Google Play requires the privacy policy on an active, public, non-geofenced HTML URL and a working web account-deletion resource. These pages are static HTML.
- In W03 all of these show placeholders; **no legal text is published or invented**.

## 8. Future CMS

Not planned. If the owner ever approves one, see [docs/future-cms-migration.md](future-cms-migration.md).

## W05 additions

- **Company page text** is content: `home.json` (hero and About teaser), `portfolio.json` (Games and Upcoming page text), `about.md` / `support.md` (frontmatter `eyebrow`, `lead`; Markdown body), `contact.json` (`eyebrow`, `supportPrompt`, verified addresses). `PortfolioContent` and the new fields are part of the storage-independent model in `src/types/content.ts`.
- **Page approval states**: company pages `placeholder` → `pending-approval` → `published`; static routes `prototype` → `pending-approval` → `ready`. Only `published`/`ready` are indexable (and only once indexing is enabled); both other states are release blockers (`placeholder-page`, `page-pending-approval`, `contact-not-operational`).
- **Support directory**: `PublicContentAccess.supportDirectory()` — non-draft games with at least one available permanent resource, with per-resource approval state. Drafts are excluded even when one of their documents is approved (direct URL only).
- **Platform presentation**: `presentedPlatformStatus()` in `visibility.ts` — the platform chip never reads "Available" without an active store action (W04-R02).
- **Permanent route identity**: `permanent-routes.json` entries for per-game legal/support URLs carry `gameId` (the game's `internalId`); `checkPermanentRoutes` verifies the identity at the URL and at the end of any redirect chain, and rejects game → website-wide redirects (W04-R01).
- Header and footer use the 1200 px content container; the footer's Support and Legal columns are code-defined (`footerSupportLinks`, `footerLegalLinks`).

## W06 additions

- **One game landing-page template**: `src/app/(site)/games/[slug]/page.tsx` renders `GameHero`, then the content-ordered `appearance.sections` (`GameDescriptionSection`, `GameplaySection`, `GameFeatureSection`, `ScreenshotGallery`, `GameFaqSection`), then `GameResourceLinks`. No per-game page or slug branch; a unit test scans `src/components` and the game routes for one. The theme comes from the preset registry; media and copy from `game.json`.
- **Content model**: optional `gameplayTitle` (Zod → `Game.gameplayTitle` → JSON Schema regenerated). Media roles are documented on the schema (`icon`, `logo`, `hero`, `promo`, `socialImage`, `screenshots`). `GameResourceLink.approved` and `SupportDirectoryEntry.icon` added to the public-access projection.
- **Media validation**: `src/lib/content/image-size.ts` reads PNG/WebP/JPEG headers (no dependency); declared size or extension mismatches are publication errors. Release check: a featured game without `media.promo` is a `missing-game-media` blocker; the game template's readiness is `pending-approval` (owner approval pending) instead of `prototype`.
- **Fixture sites and `public/`**: a fixture site is built from the same `public/` folder, so in fixture mode only, validation skips the real site's `public/games/<slug>/` folders (`ContentRoots.realSitePublicGames`). The real site never skips anything.
- **Client JavaScript**: `ScreenshotGallery` is the only new client component (strip controls and a native `<dialog>` viewer); no gallery library.
