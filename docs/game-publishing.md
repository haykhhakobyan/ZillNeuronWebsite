# Game publishing guide

How games appear on the website, and how to add, publish, unpublish, archive, discontinue, rename and validate them. Everything is done by editing files in `content/games/<slug>/` — no code changes and no admin panel. General content rules (file conventions, company pages, settings, Git restore) are in [content-management.md](content-management.md).

Command Prompt examples assume the project folder:

```bat
cd /d C:\Users\haykh\Documents\Projects\Git\Web\ZillNeuron
```

## 1. Two independent settings: lifecycle and publication

**Lifecycle** (`lifecycle`) is the real product stage. **Publication** (`publication`) decides whether the promotional page is public. They never influence each other: a released game can have an unpublished page, and a game in development can have a published page.

| `lifecycle`      | Meaning                                      | Status shown on the site                                            |
| ---------------- | -------------------------------------------- | ------------------------------------------------------------------- |
| `in-development` | Development is underway                      | In development                                                      |
| `coming-soon`    | Publicly announced, not released             | Coming soon                                                         |
| `alpha`          | Early testing                                | Alpha testing                                                       |
| `beta`           | Advanced testing                             | Beta testing                                                        |
| `released`       | Publicly released                            | **Available now** if a store link is active, otherwise **Released** |
| `discontinued`   | Active distribution or development has ended | Discontinued                                                        |

Normal progression: `in-development` → `coming-soon` → `alpha` → `beta` → `released` → (later) `discontinued`. Steps may be skipped and reversed: you can postpone a release, return a game to development or correct a mistake at any time. Validation warns about unusual combinations (for example a live store link while still in beta, or a release date in the past for an unreleased game) but never blocks a legitimate decision.

| `publication` | Meaning                                                                          |
| ------------- | -------------------------------------------------------------------------------- |
| `draft`       | Not public. Nothing about the game is rendered, listed, pre-rendered or shipped. |
| `published`   | Public promotional page and listings.                                            |
| `unpublished` | Promotional page withdrawn (404). Legal and support URLs **stay available**.     |

Plus `archived: true` (page reachable, removed from every listing) and `featured: true` (homepage promotion).

## 2. Publication and visibility matrix

Every page uses the same rules (`src/lib/data/visibility.ts`); no page filters games on its own.

| Scenario                                      | Game page `/games/<slug>`  | Homepage featured | Homepage upcoming   | `/games` portfolio          | `/games/upcoming` | Metadata / sitemap*     | Legal & support URLs                   |
| --------------------------------------------- | -------------------------- | ----------------- | ------------------- | --------------------------- | ----------------- | ----------------------- | -------------------------------------- |
| Confidential (unannounced)                    | —                          | —                 | —                   | —                           | —                 | —                       | **Not in the repository at all** (§10) |
| `draft`                                       | 404                        | no                | no                  | no                          | no                | none                    | 404 (unless a document is `approved`)  |
| `published`, in development … beta            | ✓                          | if `featured`     | ✓ (if not featured) | "In development & upcoming" | ✓                 | page metadata           | ✓                                      |
| `published`, `released`, store link active    | ✓                          | if `featured`     | no                  | "Available now"             | no                | page metadata           | ✓                                      |
| `published`, `released`, no active store link | ✓ ("Released")             | if `featured`     | no                  | "More Games"                | no                | page metadata           | ✓                                      |
| `published`, `discontinued`                   | ✓ ("Discontinued")         | **no**            | no                  | "More Games"                | no                | page metadata           | ✓                                      |
| `published` + `archived: true`                | ✓ (reachable, not indexed) | no                | no                  | no                          | no                | noindex, not in sitemap | ✓                                      |
| `unpublished`                                 | 404                        | no                | no                  | no                          | no                | none                    | ✓ (placeholder or approved)            |

\* Search indexing is disabled until launch, and game pages enter the sitemap only once the game page template is approved (W06). Approved legal documents enter the sitemap once indexing is enabled. Redirected (old) URLs never appear in the sitemap.

**Sections hide themselves when empty**: no "Featured", "Available now", "Upcoming" or "More Games" section is shown without games (W05: the empty "Available now" heading is gone), and no fictional placeholder games are ever generated. Section titles and descriptions are content (`content/company/portfolio.json`); the section is titled "More Games" (W05 final; briefly "Other released games" during W05). Wording only — the rule is unchanged: released games without an active store link, and discontinued games.

**Support hub** (`/support`, W05): lists every non-draft game with at least one public legal or support page — including unpublished, archived and discontinued games, which may still need support. Draft games are never named there.

**Order** is deterministic everywhere: `displayOrder` (lower first), then title, then the permanent `internalId`. Two published games with the same `displayOrder` produce a warning.

## 3. Featured games

A game is featured only if it is `published`, not `archived`, not `discontinued`, and `featured: true`. Several games may be featured: one game uses the spotlight layout, two or more use the card grid (existing W02 layouts). A featured game is not repeated in the homepage "Upcoming" section.

If a featured game is unpublished, archived or discontinued it simply disappears from the featured section; legal and support URLs are unaffected. Validation shows a **warning** ("featured has no effect") — never an error.

## 4. Upcoming games

Upcoming = published, not archived, lifecycle `in-development`, `coming-soon`, `alpha` or `beta`. Drafts, archived, released and discontinued games never appear, in production or in any build.

**Staged multi-platform releases**: the game's lifecycle describes the game, platform statuses describe each platform. A game released on Android with iOS still coming is `"lifecycle": "released"` with Android `live` and iOS `coming-soon`. It appears once, under "Available now" — not also under Upcoming — and its page lists iOS as "Coming soon".

## 5. Platforms, store links and availability

```json
"platforms": [
  { "platform": "android", "status": "live", "storeUrl": "https://play.google.com/store/apps/details?id=<package>", "storeUrlConfirmed": true },
  { "platform": "ios", "status": "coming-soon", "releaseNote": "Planned for 2027" }
]
```

| `status`      | Shown on the site                                                  | Store link (action)                                                                        |
| ------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `hidden`      | Never (use for unannounced platforms)                              | No                                                                                         |
| `coming-soon` | "Coming soon"                                                      | No                                                                                         |
| `testing`     | "In testing" (public wording only)                                 | **Never** — no testing links, ever                                                         |
| `live`        | "Available" — only with an active store link (otherwise see below) | Yes, if `storeUrl` is set **and** `storeUrlConfirmed: true` **and** the game is `released` |
| `removed`     | "No longer available"                                              | No                                                                                         |

Platforms: `android`, `ios`, `windows`, `steam`, `web`, `other`.

**Store URL rules** (checked offline, by URL structure only):

| Platform       | Accepted form                                                                        |
| -------------- | ------------------------------------------------------------------------------------ |
| `android`      | `https://play.google.com/store/apps/details?id=<package.name>` (optional `hl`, `gl`) |
| `ios`          | `https://apps.apple.com/<country>/app/<name>/id<number>`                             |
| `steam`        | `https://store.steampowered.com/app/<id>/<name>/`                                    |
| `windows`      | `https://apps.microsoft.com/detail/<product id>` or a Steam page                     |
| `web`, `other` | any public `https://` URL                                                            |

Always rejected: `http:` and other schemes, look-alike hosts (`play.google.com.evil.example`), embedded credentials, ports, fragments, tracking parameters (`utm_*`, `gclid`, `pcampaignid` …), developer-account pages instead of the game listing, Play testing / internal-test links, TestFlight and Firebase App Distribution links. Release notes may not contain links or email addresses.

**No contradictory availability (W05, W04-R02).**

- A **pre-release** game (`in-development`, `coming-soon`, `alpha`, `beta`) with a `live` platform is a **publication error**: it would be "upcoming" and downloadable at the same time. When a game launches on a platform, set `"lifecycle": "released"` (other platforms can stay `coming-soon`). For a public early-access or open-testing phase, keep the platform at `testing` — the site shows "In testing" and no store link.
- A **discontinued** game that still lists a platform as `live` (a warning) is shown as "No longer available" for that platform, never "Available", and has no store link.
- "Available" on a platform chip and "Available now" on a game always come from the same rule (`storeActions` / `presentedPlatformStatus` in `src/lib/data/visibility.ts`).

**Validation cannot know whether a listing exists or belongs to ZillNeuron** (for example a listing under the old development account). That is why a live store link needs `"storeUrlConfirmed": true`, which you set only after opening the URL yourself. Without it, a published game fails validation.

**Available** = published, not archived, `released`, and at least one platform with an active store link. A released game whose platforms are all removed is shown as "Released" under "More Games", with the sentence "… is not currently available in app stores." A store URL alone never makes a game available. A live platform is a plain text link on the game hero (cards and the spotlight stay informational, with a single link to the game page). **Official store badge artwork is not used yet (W06 decision):** no production listing exists, and the badge kits' usage terms must be checked when one does. `showBadge` is kept for that moment and has no visible effect today.

**Game page consistency (W06, closes W04-R02).** Status badge, platform chips, availability sentence and store links on the game hero all derive from `storeActions` / `presentedPlatformStatus` / `publicStatus`. Tested with the real template (`tests/unit/game-page-template.test.ts`): a pre-release game with a confirmed live URL shows no store link; a released game can be "Available" on Android while iOS is "Coming soon" (one link only); an unconfirmed URL, a `removed` platform or a discontinued game never produce a link; game cards never contain a store link. Blockmates today: `in-development`, Android `coming-soon`, no store URL → "In development", "Android · Coming soon", "not yet available in app stores".

## 6. Operations

All operations are file edits followed by `pnpm content:validate`, a check in `pnpm dev`, `pnpm check`, commit and (from W09) deployment.

| Operation       | Edit                                                                                           | Effect                                                                                                                      |
| --------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **Create**      | `pnpm content:new-game <slug> --title "…"` (or copy `templates/game/`)                         | New draft; invisible everywhere                                                                                             |
| **Preview**     | `.env.local`: `ZN_PREVIEW_DRAFTS=true`, then `pnpm dev`                                        | Draft shown locally with a "LOCAL DRAFT PREVIEW" banner                                                                     |
| **Publish**     | `"publication": "published"`, choose `lifecycle`, optional `featured`, register permanent URLs | Page, listings, legal/support URLs go live on the next deployment                                                           |
| **Release**     | `"lifecycle": "released"`, platform `live` + `storeUrl` + `storeUrlConfirmed: true`            | Moves from Upcoming to Available now                                                                                        |
| **Unpublish**   | `"publication": "unpublished"`                                                                 | Page 404, gone from listings; legal/support URLs remain                                                                     |
| **Republish**   | `"publication": "published"`                                                                   | Page returns with the same `internalId` and URL                                                                             |
| **Archive**     | `"archived": true`                                                                             | Page reachable but unlisted and not indexed; legal/support remain                                                           |
| **Discontinue** | `"lifecycle": "discontinued"`, platforms `removed`                                             | Labelled Discontinued, only under "More Games", no store links; add `archived: true` to hide it from the portfolio entirely |
| **Rename slug** | See §8                                                                                         | Old URLs redirect permanently                                                                                               |

Never change `internalId`. Never return a game whose legal URLs are registered to `draft` without redirects (validation stops you).

## 7. Permanent legal and support URLs

Each non-draft game has `/games/<slug>/privacy`, `/terms`, `/support` and, when `accountDeletionApplicable` is true, `/delete-account`. They are independent of the promotional page: they keep working when the game is unpublished, archived, discontinued or no longer on any platform.

- **Register** every URL you give to a store or to players in `content/settings/permanent-routes.json`, **with the game's identity** (W05, W04-R01):

  ```json
  {
    "path": "/games/blockmates/privacy",
    "reason": "Blockmates privacy policy URL for store listings",
    "gameId": "blockmates"
  }
  ```

  `gameId` is the game's permanent `internalId` (it does not change when the slug is renamed). It is required for every `/games/<slug>/{privacy,terms,support,delete-account}` entry. Validation then fails if the URL would ever break.

- A registered legal URL may only be redirected to the **same kind of resource of the same game** (privacy → privacy at the game's new slug; account deletion → the game's account-deletion page). Validation rejects: a redirect to an unrelated page; a redirect (or chain) ending at **another game's** document of the same type; a slug that now belongs to a different game (`gameId` ≠ the `internalId` at that slug); and a redirect to the website-wide `/privacy`, `/terms` or `/support`.
- **Shared company policy:** a website-wide document may cover a game only when that coverage is explicitly established and approved. There is no mechanism for this yet, so such redirects are rejected; if the owner wants shared policies, W07 adds an explicit, approved coverage declaration.
- **URL continuity ≠ readiness.** A placeholder page keeps the URL working, but it is not a legal document. `pnpm content:validate:release` reports every placeholder, draft or unregistered resource as a release blocker (§11).
- Blockmates keeps `accountDeletionApplicable: true` provisionally (guest play, account sign-in and cloud sync are planned); the final deletion workflow and legal text belong to W07.

## 8. Changing a slug

Avoid it for public games. If necessary (example: `old-name` → `new-name`):

1. Keep `internalId` unchanged.
2. Rename `content/games/old-name/` to `content/games/new-name/` and set `"slug": "new-name"`.
3. Rename `public/games/old-name/` to `public/games/new-name/` and update every media `src`.
4. Update navigation or Markdown links that mention the old URL (validation lists broken links).
5. Add permanent redirects in `content/settings/redirects.json`:

   ```json
   { "source": "/games/old-name", "destination": "/games/new-name", "permanent": true },
   { "source": "/games/old-name/privacy", "destination": "/games/new-name/privacy", "permanent": true },
   { "source": "/games/old-name/terms", "destination": "/games/new-name/terms", "permanent": true },
   { "source": "/games/old-name/support", "destination": "/games/new-name/support", "permanent": true },
   { "source": "/games/old-name/delete-account", "destination": "/games/new-name/delete-account", "permanent": true }
   ```

6. In `permanent-routes.json` **keep** the old paths (they are historical obligations, now satisfied by the redirects) and add the new ones — all with the same `"gameId"` (the unchanged `internalId`).
7. Run `pnpm content:validate` and `pnpm check`. Update store listings to the new URLs.

Validation rejects duplicate sources, self-redirects, loops, redirects that hide an existing page, reserved paths (`/_next`, `/api`, `/dev`, `/admin`), external or unsafe destinations, destinations that do not exist (for example an unknown or draft game) and warns about chains. Canonical URLs always use the current slug; redirected URLs never appear in the sitemap.

## 9. Media

Only approved, public files, in `public/games/<slug>/` (see [asset inventory](asset-inventory.md#static-media-conventions-w03)): lowercase names, `png`, `jpg`, `jpeg`, `webp` or `avif`, each referenced from `game.json` with real `width`, `height` and meaningful `alt`. Validation fails for missing files, files in another game's folder, symbolic links, unsupported file types (psd, svg, video, archives …), media folders of draft or unknown games and drafts that reference public media. Unreferenced files are warnings (release blockers in the release check). Missing final artwork does not stop a build: labelled placeholders are shown.

## 10. Content categories and confidentiality

| Category                           | Where it lives                                      | Committed? | In deployments?                                               |
| ---------------------------------- | --------------------------------------------------- | ---------- | ------------------------------------------------------------- |
| Published public content           | `content/`, `public/`                               | Yes        | Yes                                                           |
| Non-confidential unpublished draft | `content/` with `publication: draft`                | Yes        | Server-side files only; never rendered or in the build output |
| Confidential unannounced content   | `confidential/` (local only) or outside the project | **No**     | **No**                                                        |
| Confidential internal media        | `confidential/` or `private-assets/` (local only)   | **No**     | **No**                                                        |
| Private testing information        | Not in this project (store consoles, private notes) | **No**     | **No**                                                        |
| Secrets and credentials            | Password manager; `.env.local` only if ever needed  | **No**     | Environment variables only                                    |

**`confidential/`** is a local working folder in the project root for material that must not leak (an unannounced game's notes and artwork). It is:

- git-ignored (never committed) and listed in `.vercelignore` (never uploaded by `vercel` CLI deployments);
- outside game discovery (`content/games/` only), excluded from TypeScript, ESLint, Prettier and server file tracing;
- watched: `pnpm content:validate` fails if a confidential file is copied into `content/` or `public/` (identical bytes) or if a line of a confidential text file appears in `content/`; `pnpm build` fails if confidential text or files appear in the build output.

These are safety nets, not guarantees: a text scan cannot recognise reworded content. The rule is simple — **confidential material never goes into `content/` or `public/`**, and a private Git repository is not a confidentiality control. If in doubt, keep it outside the project folder entirely.

Drafts are not confidential: a draft is something you would not mind being in the private repository. Draft games are filtered by the visibility rules, draft legal text is discarded at load time, and the post-build check fails if draft text appears in the output. The content folder (including drafts) is available to server functions for on-demand 404 pages; it is never served as files.

## 11. Validation levels

| Command                         | Meaning                                                                                                                                    | When                                                         | Current result                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ | --------------------------------------------------------------- |
| `pnpm content:validate`         | **Valid to build**: structure, safety, publication rules, schemas in sync, local-only folders excluded                                     | After every edit; before every build; CI                     | Passes (3 expected warnings)                                    |
| `pnpm build`                    | Validation → Next.js build → build-output check (leaks, pre-rendered routes, source maps, traces)                                          | Before committing (`pnpm check`); Vercel build command (W09) | Passes                                                          |
| `pnpm content:validate:release` | **Ready to launch**: approved legal/support documents, real pages, logo exports, game artwork, registered permanent URLs, no fixture build | Before launch (W10)                                          | **Fails by design** until W05–W07 content and W06 artwork exist |

Important: running `next build` directly still refuses invalid content (the content loader throws), but it skips the post-build output check. Always use `pnpm build`; the Vercel build command must be `pnpm build` (W09).

## 12. IDE assistance (JSON Schema)

Content JSON files start with a `"$schema"` line pointing to generated schemas in `schemas/content/`. Editors that support JSON Schema (VS Code, Visual Studio, Rider/WebStorm) then offer field completion, allowed values (lifecycle, publication, platform status …), hover descriptions, required-field and unknown-field warnings while you type.

- Generated from the validator's Zod schemas: `pnpm content:schema`. Never edit them by hand; `pnpm content:validate` fails when they are stale.
- `.vscode/settings.json` maps the schemas by file location as well (useful for files without a `"$schema"` line).
- JSON Schema cannot express cross-field rules (store links only when live), file checks (media exists, folder = slug), cross-file rules (links, redirects, permanent URLs) or publication policies. The editor catches typos and wrong values; `pnpm content:validate` remains authoritative.

## 13. Adding a game — checklist

1. Decide whether it may be in the repository at all (§10).
2. `pnpm content:new-game my-game --title "My Game: Subtitle"` — creates `content/games/my-game/` as a draft (never overwrites; rejects reserved and duplicate slugs).
3. Replace every `REPLACE:` value. Set platforms (start `hidden`), `accountDeletionApplicable` (delete `delete-account.md` if there are no accounts).
4. `pnpm content:validate` — draft notices are expected; fix errors.
5. Preview with `ZN_PREVIEW_DRAFTS=true` + `pnpm dev`; check desktop and mobile.
6. After approval: publish (§6), register the permanent URLs with `"gameId": "<internalId>"` (§7), add approved media (§9), `pnpm check`, review `git diff`, commit.

The template lives in `templates/game/` with its own README; it is never discovered or built.

## 14. Troubleshooting

| Message                                                         | Meaning / fix                                                                                   |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `This value is still a template placeholder (REPLACE: …)`       | Replace the text. Blocks publication; only a notice while the game is a draft.                  |
| `The android store link has not been confirmed`                 | Open the URL, confirm it is the ZillNeuron listing, set `"storeUrlConfirmed": true`.            |
| `Not a Google Play listing URL`                                 | Use `https://play.google.com/store/apps/details?id=<package>` without extra parameters.         |
| `Tracking parameter "utm_source" is not allowed`                | Remove tracking parameters.                                                                     |
| `featured has no effect`                                        | Warning only: the game is unpublished, archived or discontinued.                                |
| `… is live while the lifecycle is "beta"`                       | Warning: the game stays under Upcoming until `released`.                                        |
| `Permanent privacy URL … is not an equivalent privacy resource` | Redirect old legal URLs to the same document type at the new location.                          |
| `Permanent URL … would stop working`                            | Keep the game non-draft and the document present, or add a matching redirect.                   |
| `The generated JSON Schema is missing or out of date`           | Run `pnpm content:schema` (after schema changes).                                               |
| `This file is identical to the local-only file confidential/…`  | Remove the copy from `content/` or `public/`.                                                   |
| `FAILED: … contains text from …` (after `pnpm build`)           | Draft, unverified or confidential text reached the build; remove it from the published content. |
| Release check `BLOCKS RELEASE …`                                | Expected before launch; each line says what is missing and in which milestone.                  |
