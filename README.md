# ZillNeuron.Website

The official website of **ZillNeuron**, an independent game development and publishing studio. Domain: `https://zillneuron.com`. Slogan: _Built to Play. Designed to Think._

> **Current milestone: W06 — Reusable game pages & Blockmates** (implemented; awaiting owner visual and copy approval).
> A locally running prototype. All content lives in JSON and Markdown files under [`content/`](content/), validated on every build; new games are added with content files only. There is **no CMS, no database and no admin panel** ([ADR 0007](docs/decisions/0007-file-based-content-no-cms-no-database.md)). It is not deployed yet; copy, typography and the Blockmates theme are provisional. The approved ZillNeuron logo package (W05) and the supplied Blockmates website media (W06) are integrated.

## Architecture

| Area            | Choice                                                                      |
| --------------- | --------------------------------------------------------------------------- |
| Framework       | Next.js 16 (App Router, React Server Components), React 19                  |
| Language        | TypeScript (strict)                                                         |
| Styling         | Tailwind CSS v4 + CSS custom-property design tokens                         |
| Content         | JSON + Markdown files in Git (`content/`), validated with Zod at build      |
| Media           | Static files in `public/` (publicly intended media only)                    |
| CMS / database  | None (deferred; would need explicit owner approval)                         |
| Hosting (W09)   | Vercel Pro · DNS: Cloudflare                                                |
| Email (W09)     | Business mailbox with aliases · Resend only if transactional mail is needed |
| Testing         | Vitest · Playwright · axe-core · content validation · build-output check    |
| Package manager | pnpm                                                                        |

Details: [`docs/architecture.md`](docs/architecture.md). Roadmap: [`docs/roadmap.md`](docs/roadmap.md).

## Prerequisites

- **Node.js 24 LTS** (24.22.3 or newer). Node 22.23.5+ also works.
- **pnpm 12.23.0** (pinned in `package.json` → `packageManager`).
- **Git**.

### Windows setup (one time, Command Prompt)

1. Install Node.js 24 LTS from <https://nodejs.org/> (Windows Installer `.msi`), or: `winget install OpenJS.NodeJS.LTS`
2. Open a **new** Command Prompt and check: `node -v`
3. Install pnpm: `npm install -g pnpm@12.23.0`
4. Check: `pnpm -v`

## Install and run

```bat
cd /d C:\Users\haykh\Documents\Projects\Git\Web\ZillNeuron
pnpm install
pnpm dev
```

| Page                                    | URL                                       |
| --------------------------------------- | ----------------------------------------- |
| Homepage                                | <http://localhost:3000/>                  |
| Blockmates landing page                 | <http://localhost:3000/games/blockmates>  |
| Games portfolio                         | <http://localhost:3000/games>             |
| Design system review (development only) | <http://localhost:3000/dev/design-system> |

Stop the development server with **Ctrl + C**. No credentials are needed; optional flags are in [`.env.example`](.env.example).

## Editing content

Read [`docs/content-management.md`](docs/content-management.md) and, for games, [`docs/game-publishing.md`](docs/game-publishing.md). In short: edit files under `content/`, run `pnpm content:validate`, check the page in `pnpm dev`, commit, deploy. New game: `pnpm content:new-game my-game --title "My Game"`. JSON files carry a `"$schema"` line, so VS Code, Visual Studio and Rider offer completion and inline checks.

## Scripts

| Command                         | What it does                                                                              |
| ------------------------------- | ----------------------------------------------------------------------------------------- |
| `pnpm dev`                      | Development server with hot reload on port 3000                                           |
| `pnpm content:validate`         | Validates everything in `content/` and the confidentiality of `public/`                   |
| `pnpm content:validate:release` | Launch-readiness check (fails by design until legal text, pages and artwork are approved) |
| `pnpm content:schema`           | Regenerates the editor JSON Schemas in `schemas/content/`                                 |
| `pnpm content:new-game <slug>`  | Creates a draft game from `templates/game/`                                               |
| `pnpm build`                    | `content:validate` → production build → `content:check-build` (fails on invalid content)  |
| `pnpm content:check-build`      | Scans the last build for draft, placeholder or unverified text                            |
| `pnpm start`                    | Serves the production build (run `pnpm build` first)                                      |
| `pnpm typecheck`                | TypeScript strict validation                                                              |
| `pnpm lint`                     | ESLint                                                                                    |
| `pnpm format` / `format:check`  | Prettier write / verify                                                                   |
| `pnpm test` / `test:watch`      | Unit tests (Vitest)                                                                       |
| `pnpm test:e2e`                 | Browser + accessibility tests (Playwright + axe) against a production build on port 3100  |
| `pnpm check`                    | typecheck → lint → format:check → content:validate → test → build                         |

### Browser tests

First time only: `pnpm exec playwright install chromium`, then `pnpm test:e2e`. If the browser download is blocked, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to an installed Chrome/Chromium.

### Lighthouse (lab measurement, optional)

```bat
pnpm build && pnpm start
rem in another Command Prompt:
pnpm dlx lighthouse@12 http://localhost:3000/ --view
```

## Project structure

```
content/               website content (JSON + Markdown) — see docs/content-management.md
public/                publicly intended static media only
schemas/content/       generated JSON Schemas for editor assistance
templates/game/        new-game template (never built)
confidential/          LOCAL ONLY, git-ignored — confidential material (create it when needed)
scripts/               content validation and build-output check
src/app/(site)/        public website routes (own root layout)
src/components/        layout · ui · game · blocks · content (Markdown)
src/lib/content/       file-based content provider (schemas, validation, public access)
src/lib/data/          public data boundary used by pages
src/lib/config/        brand constants, routes, reserved slugs, env flags
src/styles/, src/themes/  design tokens, themes, fonts
tests/unit, tests/e2e  Vitest and Playwright tests
docs/                  architecture, roadmap, security, content management, decisions
```

## Known limitations (W06)

- The approved ZillNeuron logo package (W05) and the Blockmates website media (W06: icon, symbol, key art, spotlight art, social image, 8 authentic screenshots) are integrated. Five optional Blockmates files are in `public/` but unused (owner decision pending; see `docs/asset-inventory.md`).
- Copy, typography (Sora + Inter) and the Blockmates "Paper Light" theme are **provisional**. The company pages (W05) and the Blockmates page (W06) use **proposed** copy awaiting owner approval.
- Legal and game support documents are **placeholders**; no legal text exists yet (W07). The Contact page states that the business email is being set up (W09) and shows no email address.
- Search-engine indexing is disabled (`robots.txt` disallows all; pages are `noindex`).
- Not deployed; no domain, email or hosting configured yet (W09).
- `pnpm content:validate:release` reports the expected launch blockers (24 after W06: placeholder legal text and permanent URLs, pages and the game template awaiting approval, contact mailbox, five unreferenced optional media files).

## Documentation

- [`docs/content-management.md`](docs/content-management.md) — owner guide to editing and publishing content
- [`docs/game-publishing.md`](docs/game-publishing.md) — games: lifecycle, publication, platforms, publishing operations, slugs, template
- [`docs/architecture.md`](docs/architecture.md) — architecture, content flow, visibility, boundaries
- [`docs/roadmap.md`](docs/roadmap.md) — revised W01–W10 roadmap
- [`docs/security.md`](docs/security.md) — security requirements
- [`docs/future-cms-migration.md`](docs/future-cms-migration.md) — if a CMS is ever approved
- [`docs/development.md`](docs/development.md) — environment, conventions, validation
- [`docs/design-system.md`](docs/design-system.md) — tokens, typography, components, themes, accessibility
- [`docs/asset-inventory.md`](docs/asset-inventory.md) — brand and game assets: available vs missing
- [`docs/decisions/`](docs/decisions/) — architecture decision records
- [`CLAUDE.md`](CLAUDE.md) — instructions for AI-assisted development sessions
