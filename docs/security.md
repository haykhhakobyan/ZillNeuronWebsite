# Security requirements (revised in W03, extended in W04, W05 and W06)

With no database, CMS, admin panel or login ([ADR 0007](decisions/0007-file-based-content-no-cms-no-database.md)), the site has no authentication surface and no stored user data. The requirements that remain are below. Requirements for admin authentication, CMS access control, database isolation and migrations are **removed** and return only as conditional requirements if a CMS is ever approved (§6).

## 1. Transport and headers

- HTTPS only (Vercel + Cloudflare, W09). HSTS once the domain is final.
- Security headers in `next.config.ts`: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` (implemented). Content-Security-Policy planned for W08.
- `poweredByHeader: false`.

## 2. Dependencies and supply chain

- Exact versions pinned; lockfile committed; `pnpm install --frozen-lockfile` in CI.
- Install scripts allowed only by explicit list (`pnpm-workspace.yaml` → `allowBuilds`; currently none run).
- New dependencies need a written reason (ADR 0008 for W03's). Dependency audit in W08.

## 3. Secrets

- No secrets are needed today. Never commit `.env*` (except `.env.example`), keys, tokens, Unity or Play Console credentials.
- A future server-only secret (e.g. a Resend API key) is validated in `src/lib/config/env.ts` and never uses the `NEXT_PUBLIC_` prefix.

## 4. Content safety

- **Safe parsing.** JSON is parsed and validated against strict Zod schemas (unknown keys rejected). YAML frontmatter uses the YAML 1.2 core schema with aliases and duplicate keys rejected.
- **Safe Markdown.** Ordinary Markdown + GFM only. Raw HTML (including `<script>`, `<iframe>` and comments), images, MDX statements and `#` headings are rejected at validation; the renderer additionally skips HTML, renders only an element allow-list and neutralizes unsafe links.
- **Safe URLs.** Allowed: internal paths, in-page anchors, `https://` (no embedded credentials) and `mailto:` where permitted. Rejected: `javascript:`, `data:`, `vbscript:`, `file:`, `http:`, protocol-relative and relative links. Internal links must point to existing public pages.
- **No arbitrary code or styling from content.** Themes are chosen from a fixed preset list; no CSS, HTML or scripts in content. Canonical URLs are always derived from the route — content cannot set them.
- **No path traversal.** File paths are never built from URL input. Game folders are discovered once; requests are resolved against validated in-memory entries. Symbolic links in `content/` are rejected. Game routes use `dynamicParams = false`.
- **Store links.** Only on `live` platforms, only on exact official store hosts with the listing URL structure (no look-alike subdomains, credentials, ports, fragments or tracking parameters), never private testing links (Play testing tracks, TestFlight, Firebase App Distribution), and no links or emails in public release notes. Validation is structural and offline; a store action is rendered only after the owner sets `storeUrlConfirmed` (listing exists and belongs to ZillNeuron). Discontinued games never show store actions.

## 5. Drafts, previews and confidential material

Content categories (details: [game-publishing.md §10](game-publishing.md#10-content-categories-and-confidentiality)): published public content · non-confidential drafts · confidential unannounced content · confidential internal media · private testing information · secrets. Only the first two may be in the repository; only the first is ever rendered.

- **Drafts are never rendered or shipped.** Draft games are filtered by `src/lib/data/visibility.ts`; draft legal/support text is discarded by the loader; unverified contact addresses and hidden platforms are removed before rendering.
- **No public draft preview.** Local draft preview exists only under `pnpm dev` with `ZN_PREVIEW_DRAFTS=true`. Every production build ignores it (tested: a production build made with the variable set exposes no draft). It cannot be switched on by query strings, cookies (including Next.js preview/draft-mode cookies) or headers — tested against the fixture build. Vercel preview deployments are production builds and must keep **Deployment Protection** enabled (W09).
- **Confidential material stays out of deployment inputs.** It belongs in the local `confidential/` folder (or `private-assets/`, or outside the project): git-ignored, in `.vercelignore`, excluded from TypeScript/ESLint/Prettier and from server file tracing (`outputFileTracingExcludes`). `pnpm content:validate` fails if those folders are not ignored, if a confidential file is copied byte-for-byte into `content/` or `public/`, or if a line of a confidential text file appears in `content/`.
- **Build-output check** (`pnpm build` → `content:check-build`): fails if draft, placeholder or unverified text, text or files from local-only folders, or client source maps appear in the output, or if a server trace includes a local-only or test folder. It also verifies every published page and permanent URL was pre-rendered (or redirected) and no draft route was generated.
- **Limits.** The text scan finds fragments of 16+ characters; it cannot recognise reworded, translated, encoded or image content. Draft fragments identical to public text are skipped. Exclusion from `vercel` CLI uploads relies on `.vercelignore` and could not be exercised without a Vercel project; Git-based deployments receive only committed files. These are safety nets — the rule is that confidential material never enters `content/` or `public/`.
- **Server-side content.** `content/` (including drafts) is available to server functions for on-demand 404 rendering; it is never served as static files.
- **Test fixture site.** `ZN_FIXTURE_SITE` accepts only existing names under `tests/fixtures/sites/`; fixture builds go to `.next-fixture/`, show a banner and fail the release check. Never set it on a deployment.
- `robots.txt`/`noindex` reduce indexing but are **not** access control. Indexing stays disabled until launch and cannot be enabled from content.

## 6. Permanent legal and support resources

- Privacy, terms, support and account-deletion URLs are registered in `content/settings/permanent-routes.json`; validation fails if one would stop resolving unless a redirect is added.
- Their availability is independent of promotional publication; feature flags cannot disable them; mandatory footer links are code-defined.
- Redirects are internal-only, validated for loops, collisions, duplicates, reserved paths and unknown destinations (no open redirects). A registered legal/support URL may only be redirected to the same kind of resource **of the same game** (W05, W04-R01: entries carry `gameId`; another game's document, a reused slug or the website-wide policy are rejected).
- The support hub (W05) names only non-draft games; a draft game's approved document stays reachable by direct URL only.
- Game media in `public/games/<slug>/` (W06): only owner-supplied files approved for public release; validation checks existence, real pixel size and file type against `game.json`. Package documents (README, inventory, handoff) are kept in `docs/media/`, never in `public/`. The Google Play package, the original `MainBackground` texture and Unity sources are not in the repository. Unreferenced files in `public/games/<slug>/` are release blockers until referenced or removed.
- Fixture builds (`ZN_FIXTURE_SITE`) skip the real site's game media folders during validation; the real build never does (unit-tested).
- Brand SVGs in `public/brand/` are served as static files (never through the image optimizer); validation rejects registered SVGs containing scripts, event handlers, embedded images or external references (W05).
- Contact actions (`mailto:`) render only for addresses marked `verified` in content; navigation, homepage, portfolio and contact support links cannot be `mailto:`.
- Placeholders keep URLs working but are not legal documents: `pnpm content:validate:release` blocks launch until every required document is approved.

## 6a. Open verification items (tracked from the W04 review)

| ID      | Item                                                                                                 | Status (W05)                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Remaining risk                                                                                                              | Milestone                                                                                                               |
| ------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| W04-R03 | Actual Vercel deployment exclusion of `confidential/`, `private-assets/`, fixtures and local outputs | **Open — not verified.** `.vercelignore`, `.gitignore`, `outputFileTracingExcludes` and the build-output check exist and pass locally; no Vercel project exists (W05 must not create one).                                                                                                                                                                                                                                                                                | A CLI upload or misconfigured project could include local-only folders; Git-based deployments receive only committed files. | **W09** (mandatory: deploy a canary file in `confidential/` and verify it is absent from the deployment and its traces) |
| W04-R04 | GitHub Actions CI executed remotely                                                                  | **Open — not verified by Claude (unchanged in W06; the local `main` still has the single W04 baseline commit; no W05/W06 commit exists).** The owner pushed the baseline commit `468e74b` to `main` on 2026-12-01, which triggers `.github/workflows/ci.yml`; Claude has no access to the repository's Actions results. The local workflow file is unchanged and still runs typecheck, lint, format check, content validation, unit tests and the canonical `pnpm build`. | A failing or never-run remote workflow would go unnoticed.                                                                  | Owner check of the Actions tab now; formal acceptance in **W09**                                                        |

## 7. Account security (MFA)

MFA is required on every account that can change the site or its domain: **GitHub** (repository), **Vercel**, **Cloudflare**, the **domain registrar** and the **business email** provider. Use an authenticator app or security key, store recovery codes offline, and limit access to the owner.

## 8. Conditional requirements if a CMS is ever approved

These apply only after explicit owner approval of a CMS (new ADR). A security review must be completed **before** any admin interface is reachable:

- Admin authentication with mandatory MFA, secure recovery, login rate limiting, session invalidation, server-enforced authorization; review any third-party auth plugin, prefer established identity-aware access over custom auth.
- Access control enforced on the server for every read and write. For **Payload** specifically: the Local API bypasses access control by default (`overrideAccess: true`); every public or user-context query must pass `overrideAccess: false` (and `user` where relevant), covered by tests.
- Database and storage isolation between development, preview and production; production migrations only through a controlled step; preview never migrates production; no production credentials or personal data outside production.
- Media storage that keeps unpublished files private, with cache invalidation on publish/unpublish.
- Backups with tested restores.
