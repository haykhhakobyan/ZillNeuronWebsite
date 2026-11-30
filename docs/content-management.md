# Content management — owner guide

Everything the website says lives in the [`content/`](../content/) folder as JSON and Markdown files tracked in Git. There is no admin panel and no database: you edit files in your IDE, check them, commit, and deploy.

**Games** — lifecycle, publication, featured/upcoming/available rules, platforms and store links, publishing operations, slug changes, the new-game template and confidential material — are covered in detail in **[game-publishing.md](game-publishing.md)**. This guide covers the general rules and the company/site content.

Examples below use **Command Prompt** (or your IDE's terminal) in the project folder:

```bat
cd /d C:\Users\haykh\Documents\Projects\Git\Web\ZillNeuron
```

## 1. The four states of a change

| State         | Where the change is                                   | Who can see it                                                    |
| ------------- | ----------------------------------------------------- | ----------------------------------------------------------------- |
| **Local**     | Saved on your PC only                                 | You, in `pnpm dev` at http://localhost:3000                       |
| **Committed** | In your local Git history (and on GitHub once pushed) | Anyone with access to the private repository — **not** the public |
| **Previewed** | Built by Vercel on a preview deployment (W09)         | People who pass Vercel Deployment Protection                      |
| **Deployed**  | Built and live on `zillneuron.com` (W09)              | Everyone                                                          |

Nothing reaches the public until it is deployed, and only **published** content is ever rendered. But committed files are not secret: see §15.

## 2. Directory overview

```
content/
├── README.md
├── settings/
│   ├── site.json              copyright holder, social links, legal lines, default description/social image
│   ├── navigation.json        main menu and footer "Explore" links
│   ├── features.json          on/off switches for optional sections
│   ├── redirects.json         old URL → new URL
│   └── permanent-routes.json  URLs that must never break (store listings, legal pages)
├── company/
│   ├── home.json              homepage hero, featured-games text, about intro
│   ├── about.md               About page
│   ├── support.md             Support hub page (game support links are added automatically)
│   ├── contact.json           Contact page and verified addresses
│   ├── privacy.md             website Privacy Policy
│   └── terms.md               website Terms of Use
└── games/
    └── blockmates/            one folder per game; the folder name is the URL slug
        ├── game.json          everything about the game page
        ├── description.md     optional long description
        ├── privacy.md         /games/blockmates/privacy
        ├── terms.md           /games/blockmates/terms
        ├── support.md         /games/blockmates/support
        └── delete-account.md  /games/blockmates/delete-account (only if accounts exist)
```

Code-defined, **not** content: the company name and slogan, the canonical domain, the mandatory footer links (Support, Privacy Policy, Terms of Use), theme presets and search-engine indexing.

## 3. File conventions

- **JSON**: double quotes, commas between entries, no trailing comma, no comments. Unknown keys are errors (they catch typos).
- **Markdown**: starts with a frontmatter block between `---` lines, then ordinary Markdown.
  - Use `##`, `###`, `####` for headings — never `#` (the page title comes from the frontmatter).
  - Allowed: paragraphs, **bold**, _italic_, lists, tables, quotes, links.
  - Not allowed: HTML tags of any kind, images, MDX, `javascript:`/`data:`/`http:` links. Validation will tell you the line.
  - Internal links start with `/` (e.g. `[support](/games/blockmates/support)`) and must point to a public page.
- **Dates**: `YYYY-MM-DD`.
- **Identifiers and slugs**: lowercase letters, digits and single hyphens (`my-game`). Reserved words such as `upcoming`, `admin`, `privacy` cannot be slugs.
- Line endings and a UTF-8 BOM from Windows editors are handled automatically.

## 4. Games — `content/games/<slug>/game.json`

One folder per game; the folder name is the URL slug. Create new games with `pnpm content:new-game <slug>` (or copy `templates/game/`). Every field is described in [game-publishing.md](game-publishing.md) and, while you type, by your editor (§13a). The key fields:

- `internalId` (permanent), `slug` (= folder name), `title`, `shortName`, optional `subtitle`, `category`, `genres`
- `shortDescription`, `gameplay`, `features`, `faq`, optional `description.md`
- `lifecycle` (`in-development` … `released`, `discontinued`) and `publication` (`draft`, `published`, `unpublished`), `archived`, `featured`, `displayOrder`, optional `releaseDate`
- `platforms` — status per platform; a `live` store link needs `"storeUrlConfirmed": true` after you checked it yourself
- `media`, `appearance` (theme preset and section order), `accountDeletionApplicable`, `seo` (title/description/social image; canonical URLs cannot be overridden)

Values beginning with `REPLACE:` are template placeholders: allowed in drafts, blocking once published.

## 5. Lifecycle and publication

Summary — full matrix in [game-publishing.md §2](game-publishing.md#2-publication-and-visibility-matrix):

| `publication` | Game page | Listings | Legal/support URLs                          |
| ------------- | --------- | -------- | ------------------------------------------- |
| `draft`       | 404       | Hidden   | 404 (unless a document is `approved`)       |
| `published`   | Public    | Shown    | Public                                      |
| `unpublished` | 404       | Hidden   | **Still public** (store links keep working) |

Lifecycle never publishes anything; publication never changes the lifecycle. `archived: true` keeps the page reachable but removes it from every listing. Discontinued games are never featured, upcoming or available.

## 6. Legal and support documents

Files: `privacy.md`, `terms.md`, `support.md`, `delete-account.md` (game folders) and `company/privacy.md`, `company/terms.md` (website).

```markdown
---
type: privacy-policy # privacy-policy | terms-of-use | support | account-deletion (must match the file name)
appliesTo: blockmates # the game's internalId, or "site"
title: Privacy Policy
status: placeholder # placeholder | draft | approved
plannedMilestone: W07 # shown on placeholder pages
---
```

- `placeholder` — the URL shows "content has not been written or approved yet". No text.
- `draft` — write the text below the frontmatter; it is validated but **never shown or included in the build**. Use this while text is under review.
- `approved` — the text is published with its dates. Add:

```yaml
status: approved
effectiveDate: 2027-01-15
lastUpdated: 2027-01-15
version: "1.0"
```

Rules:

- Every game needs `privacy.md`, `terms.md` and `support.md`; `delete-account.md` exactly when `accountDeletionApplicable` is true.
- These URLs work independently of the game page: if a game is unpublished or archived, they stay up.
- An `approved` document is public even for a draft game (useful if a store needs the policy before announcement) — this reveals the game's name, so approve only when you are ready for that.
- **Never publish legal text that has not been approved.** Keep it `draft` until it is.

## 7. Media (static files)

Put approved files in `public/games/<slug>/` (see [asset inventory](asset-inventory.md#static-media-conventions-w03)) and reference them in `game.json`:

```json
"media": {
  "icon": { "src": "/games/blockmates/icon.png", "width": 512, "height": 512, "alt": "Blockmates app icon" },
  "logo": null,
  "hero": null,
  "promo": null,
  "socialImage": null,
  "screenshots": [
    { "src": "/games/blockmates/screenshots/01.png", "width": 1080, "height": 2340, "alt": "A level with three blocks and their targets", "order": 1 }
  ],
  "placeholderScreenshotCount": 0,
  "trailer": { "provider": "youtube", "videoId": "XXXXXXXXXXX", "title": "Blockmates trailer" }
}
```

- `width`/`height` must be the real pixel size; `alt` must describe the image.
- `placeholderScreenshotCount` shows labelled empty frames while no screenshots exist (Blockmates uses 4). Set it to 0 once real screenshots are listed.
- Trailers: YouTube video id only (no embed code). The trailer is stored but not rendered yet (W06).
- **Everything in `public/` is downloadable by anyone, even if no page links to it.** See §15.

## 8. Company content

- `company/home.json` — homepage hero (eyebrow, intro, genres, buttons), featured-games description, about intro and name meaning. The slogan is code-defined.
- `company/about.md`, `company/support.md` — frontmatter `title`, `status` (`placeholder` | `published`), optional `description`, `plannedMilestone`. Placeholder pages show the body under a "Development placeholder" notice.
- `company/contact.json` — `intro` plus `addresses` (`purpose`, `label`, `email`, `verified`). **Set `verified: true` only after the mailbox exists and you received a test email.** Unverified addresses are never displayed.

## 9. Settings

- `settings/site.json` — `company.copyrightHolder`, `company.socialLinks` (official profiles only, `https://`), `company.legalLines` (legal entity details — **only after registration**, planned January 2027), `seo.defaultDescription`, `seo.defaultSocialImage`.
- `settings/permanent-routes.json` — URLs given to stores or users. Validation fails if one stops working. Add a URL here the moment you paste it into a store listing. Remove one only deliberately (and add a redirect instead where possible).

## 10. Navigation

`settings/navigation.json` has `main` (header; an item with `children` becomes a dropdown) and `footer` (the "Explore" column). Every internal link must point to an existing public page; `#anchors` are allowed on existing pages (e.g. `/games#available`). Support, Privacy Policy and Terms of Use are always in the footer and cannot be removed.

## 11. Feature flags

`settings/features.json`:

| Flag                | Controls                                 |
| ------------------- | ---------------------------------------- |
| `homeFeaturedGames` | Featured game(s) section on the homepage |
| `homeUpcomingGames` | Upcoming games section on the homepage   |
| `gameScreenshots`   | Screenshot sections on game pages        |
| `gameFaq`           | FAQ sections on game pages               |
| `footerSocialLinks` | Social links column in the footer        |

There is deliberately no flag for legal, support or account-deletion resources.

## 12. Redirects and slug changes

`settings/redirects.json`:

```json
{ "redirects": [{ "source": "/games/old-slug", "destination": "/games/new-slug", "permanent": true }] }
```

Internal paths only. Validation rejects loops, duplicates, redirects that would hide an existing page and destinations that do not exist.

**Renaming a published game's slug** (avoid if possible — the URL is permanent): follow [game-publishing.md §8](game-publishing.md#8-changing-a-slug). Old legal and support URLs must redirect to the **same kind** of document at the new location; validation rejects a redirect to an unrelated page.

## 13. Validate, preview and publish

```bat
rem 1. Check content (seconds)
pnpm content:validate

rem 2. Look at it locally
pnpm dev

rem 3. Before committing: everything, including a production build
pnpm check

rem Before launch only (fails by design until legal text, pages and artwork are approved)
pnpm content:validate:release
```

The validator prints each problem with **file**, **[entity]**, **field**, **Problem** and **Fix**, and ends with a summary:

| Severity             | Meaning                                                          | Fails the build?   |
| -------------------- | ---------------------------------------------------------------- | ------------------ |
| `ERROR`              | Broken file, invalid value, unsafe link, duplicate, …            | Yes                |
| `BLOCKS PUBLICATION` | Public content that is incomplete                                | Yes                |
| `WARNING`            | Allowed but worth attention (e.g. placeholders on a public game) | No                 |
| `DRAFT (incomplete)` | A draft that is not finished yet                                 | No                 |
| `BLOCKS RELEASE`     | Only in `content:validate:release`: not ready to launch          | Release check only |

`pnpm build` always validates first, and the build itself refuses invalid content even if validation is skipped. After the build, `content:check-build` fails if any draft, unverified or confidential text appears in the output, or if a published page or permanent URL was not generated. Always build with `pnpm build` — a bare `next build` skips that final check.

### 13a. Editor assistance

Content JSON files begin with `"$schema": "…/schemas/content/<name>.schema.json"`. VS Code, Visual Studio and Rider then show field completion, allowed values, descriptions and warnings for unknown or missing fields while you type. `.vscode/settings.json` adds the same mappings for VS Code by file location. The schemas are generated from the validator (`pnpm content:schema`); never edit them by hand. The editor cannot check everything (store links only when live, media files, links between files) — `pnpm content:validate` remains the final word.

**Local draft preview** — to see a draft game as if published, create `.env.local` (git-ignored) with `ZN_PREVIEW_DRAFTS=true` and run `pnpm dev`. A "LOCAL DRAFT PREVIEW" banner appears. This never works in a production build or on any deployment. Draft media cannot be previewed (it must not be in `public/`); placeholders are shown instead.

**Publishing workflow**

1. Edit files → `pnpm content:validate` → check in `pnpm dev`.
2. `pnpm check` (all checks and a production build).
3. Commit with a clear message, e.g. `git add content && git commit -m "Blockmates: add screenshots"`.
4. Push / deploy (from W09: pushing `main` deploys to production; other branches create protected preview deployments).

## 14. Adding a game

See [game-publishing.md §13](game-publishing.md#13-adding-a-game--checklist). In short: `pnpm content:new-game my-game --title "…"`, replace every `REPLACE:` value, `pnpm content:validate`, preview, and publish only after approval. No code changes are needed.

## 15. Drafts versus confidential material

- **Draft** = not public yet, but fine to exist in the private repository. Drafts are never rendered, never in the build output, never in the sitemap.
- **Confidential** = must not leak at all (unannounced projects such as Corners, unreleased artwork, private testing links, contracts). Keep it in the git-ignored local folder `confidential/` or outside the project. **Never put it in `content/` or `public/`.** A private Git repository is not a confidentiality control.
- `public/` is always public once deployed — even files no page links to.

Details and the safety checks: [game-publishing.md §10](game-publishing.md#10-content-categories-and-confidentiality).

## 16. Restoring with Git

```bat
rem See what changed
git status
git diff content

rem Undo uncommitted changes to one file
git restore content\games\blockmates\game.json

rem See the history of a file
git log --oneline -- content\games\blockmates\game.json

rem Bring back a file as it was in an earlier commit (then validate and commit)
git restore --source <commit-id> content\games\blockmates\game.json
```

A published mistake is fixed by restoring or correcting the file, committing, and deploying again.

## 17. Troubleshooting

| Message                                               | What to do                                                                         |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `Invalid JSON: … (line X, column Y)`                  | Look for a missing comma, a trailing comma or single quotes near that position.    |
| `Unknown field(s): …`                                 | A typo in a field name, or a field that does not exist. Compare with §4–§9.        |
| `Required field is missing.`                          | Add the named field.                                                               |
| `The slug … does not match the folder name`           | Rename the folder or the slug (see §12 if the game is public).                     |
| `Store URLs are only allowed when status is "live"`   | Remove `storeUrl` until the listing is public.                                     |
| `This is a private testing link`                      | Remove it; testing links are shared with testers privately.                        |
| `Raw HTML … is not allowed`                           | Replace the HTML with Markdown.                                                    |
| `The link "/…" does not point to a public page`       | Fix the path, or publish the page first.                                           |
| `Permanent URL … would stop working`                  | Keep the game non-draft and the document present, or add a redirect.               |
| `Media in public/ for a draft or unknown game`        | Move the files out of `public/` until the game is announced.                       |
| `Media file not found: public/…`                      | Add the file or fix the path (paths are case-sensitive on the server).             |
| Build fails with `ContentValidationError`             | Run `pnpm content:validate` for the full report.                                   |
| `FAILED: … contains text from …` (build output)       | Draft, unverified or confidential text reached published content; remove it there. |
| `The generated JSON Schema is missing or out of date` | Run `pnpm content:schema`.                                                         |
| More game-specific messages                           | See [game-publishing.md §14](game-publishing.md#14-troubleshooting).               |
