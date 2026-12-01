# Asset inventory (updated W06, 2026-12-02)

**W05 brand integration (2026-12-01):** the owner supplied the approved ZillNeuron logo package in `public/brand/` (9 files). Claude inspected the files (paths only — no text, fonts, scripts or external references; colours exactly Electric Teal `#00C9B7` and Soft White `#F5F7FA`; transparent backgrounds) and integrated them **unchanged**: nothing was redrawn, regenerated, recoloured, rotated, cropped or stretched. `pnpm content:validate` now verifies every registered brand file (exists, declared aspect ratio matches the file, SVG has no active or external content).

Before production the owner must still confirm that the logo files are **cleared for commercial use** (the presence of a file is not a licence).

## 1. Brand assets

All logo files are integrated at a fixed height with automatic width, so their own aspect ratio is always kept. Clear space comes from each file's built-in margin plus the surrounding layout (header 72 px tall; footer brand column).

| #   | Purpose                                       | File (`public/brand/`)           | Format / intrinsic size                                 | Status                                 | Where used                                                                                                                                                                                               |
| --- | --------------------------------------------- | -------------------------------- | ------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Header and mobile menu                        | `zillneuron-compact-dark.svg`    | SVG, viewBox 1498.589 × 216.483 (6.92 : 1), transparent | **Integrated**                         | `brandAssets.compactHorizontal` → `SiteHeader` (home link) and the mobile menu. Rendered 26 px tall below 380 px wide (≈ 180 px), 32 px from 380 px (≈ 222 px), 36 px from 640 px (≈ 249 px).            |
| 2   | Footer brand area                             | `zillneuron-horizontal-dark.svg` | SVG, viewBox 1583.994 × 275.886 (5.74 : 1), transparent | **Integrated**                         | `brandAssets.horizontal` → `SiteFooter`, 40 px tall (≈ 230 px).                                                                                                                                          |
| 3   | Primary logo with slogan                      | `zillneuron-primary-dark.svg`    | SVG, viewBox 1832.253 × 469.148                         | **Registered, not used in the layout** | `brandAssets.horizontalWithSlogan`. Not used in the header (slogan unreadable at 36 px) or the hero (the slogan is the `h1`). Available for future large-format use.                                     |
| 4   | Standalone symbol                             | `zillneuron-symbol.svg`          | SVG, 512 × 512                                          | **Registered**                         | `brandAssets.symbol` (source of the icon files; design-system page).                                                                                                                                     |
| 5   | Favicon                                       | `favicon.ico`                    | ICO, 16/32/48/64/128/256 px                             | **Integrated**                         | `<link rel="icon" sizes="any">` (layout metadata) and `/favicon.ico` (rewrite in `next.config.ts`, no second copy).                                                                                      |
| 6   | App icon                                      | `icon.png`                       | PNG 512 × 512                                           | **Integrated**                         | `<link rel="icon" sizes="512x512">`                                                                                                                                                                      |
| 7   | Apple touch icon                              | `apple-icon.png`                 | PNG 180 × 180                                           | **Integrated**                         | `<link rel="apple-touch-icon" sizes="180x180">`                                                                                                                                                          |
| 8   | Company social sharing image                  | `zillneuron-social.png`          | PNG 1200 × 630                                          | **Integrated**                         | `content/settings/site.json` → `seo.defaultSocialImage`: `og:image` / `twitter:image` (`summary_large_image`) on every page without its own image, including Blockmates until W06 supplies a game image. |
| 9   | Raster fallback of the compact logo           | `zillneuron-compact-dark@2x.png` | PNG 400 × 58                                            | **Available, not used by the site**    | For e-mail signatures or other places where SVG is unsuitable. Publicly reachable at its URL.                                                                                                            |
| —   | Light-background and monochrome logo variants | —                                | —                                                       | Not supplied; not needed yet           | Future light game themes / print                                                                                                                                                                         |
| —   | Vertical (stacked) logo                       | —                                | —                                                       | Not supplied; not needed               | `brandAssets.vertical` stays `null` (placeholder fallback remains in code, unused)                                                                                                                       |
| —   | Wordmark font name and licence                | —                                | —                                                       | Unknown (owner)                        | Informational only — the wordmark is always the image                                                                                                                                                    |

**Release check:** the `missing-brand-asset` blocker is resolved (approved header and footer exports registered and validated). A new release check `missing-social-image` would block launch if the default social image were removed; it passes today.

### How to replace or add a brand file

1. Copy the approved file, unchanged, into `public/brand/` (lowercase name).
2. Register or update it in `src/lib/config/brand-assets.ts` with its aspect ratio (`width`/`height` — for SVG the viewBox × 10, rounded) and alt text.
3. Run `pnpm content:validate` (checks existence, ratio, SVG safety) and `pnpm check`, then review the header, footer and mobile menu at 320, 390 and 1440 px.

## 2. Game assets (Blockmates — integrated W06, 2026-12-02)

Source: the owner-supplied `Blockmates_Final_Website_Media.zip` (installed in `public/games/blockmates/`). Its README, `asset-inventory.json` and `W06-media-handoff.md` are kept verbatim in `docs/media/blockmates/` — **not** in `public/` (they are not website media). All 18 files match the inventory's SHA-256 checksums, byte sizes, formats and pixel sizes (verified in W06 and by `tests/unit/game-page-template.test.ts`). Files were not re-exported, recolored, cropped or converted.

| Public path                                                                                           | Size                          | Role                                                      | `game.json`         | Approval                                                                      |
| ----------------------------------------------------------------------------------------------------- | ----------------------------- | --------------------------------------------------------- | ------------------- | ----------------------------------------------------------------------------- |
| `/games/blockmates/icon/blockmates-icon.png`                                                          | 512 × 512 PNG                 | App icon (hero, cards, support hub)                       | `media.icon`        | **Owner-approved** (only place the original `MainBackground` texture is used) |
| `/games/blockmates/logo/blockmates-symbol.png`                                                        | 1024 × 1024 PNG (transparent) | Three-block symbol, beside the gameplay text. No wordmark | `media.logo`        | Visual review pending                                                         |
| `/games/blockmates/artwork/blockmates-portrait-key-art.webp`                                          | 1080 × 1920                   | Game hero                                                 | `media.hero`        | Visual review pending                                                         |
| `/games/blockmates/artwork/blockmates-featured-game.webp`                                             | 1600 × 1200                   | Homepage spotlight, game cards                            | `media.promo`       | Visual review pending                                                         |
| `/games/blockmates/artwork/blockmates-social.png`                                                     | 1200 × 630                    | Social preview of `/games/blockmates`                     | `media.socialImage` | Visual review pending                                                         |
| `/games/blockmates/screenshots/01…08-*.webp`                                                          | 1080 × 1920 each              | Authentic gallery, in package order 01–08                 | `media.screenshots` | Authentic captures; page review pending                                       |
| `/games/blockmates/artwork/blockmates-landscape-key-art.webp`                                         | 1920 × 1080                   | Optional landscape art                                    | **not referenced**  | Owner decision                                                                |
| `/games/blockmates/logo/blockmates-symbol-512.png`                                                    | 512 × 512 PNG                 | Smaller symbol (Next.js resizes the 1024 px file)         | **not referenced**  | Owner decision                                                                |
| `/games/blockmates/screenshots/09-level-29-in-progress.webp`, `10-main-menu.webp`, `11-settings.webp` | 1080 × 1920                   | Optional alternatives                                     | **not referenced**  | Owner decision                                                                |

Alt text comes from the package inventory, checked against each image in W06; one correction: screenshot 05 shows a **vertical** line of obstacles (the inventory said "central row").

Not in this repository (by design): the Google Play listing package (icon, feature graphic, 8 marketing screenshot compositions), the original `MainBackground.webp`, Unity sources. Store marketing composites are never used as gallery screenshots.

**Fonts:** no licensed Kalam font was supplied; the promotional compositions use Comic Neue for captions (baked into the images, unchanged). Nothing was added to `src/styles/fonts/`.

**Commercial-use clearance** of the artwork and fonts inside the supplied compositions is a separate production requirement; receiving the files does not establish it.

**Media requirements for a future game:** square icon (512 × 512), key art (portrait 1080 × 1920 or landscape 1920 × 1080), 4:3 spotlight art (1600 × 1200) if it will be featured, social image 1200 × 630, 2–12 authentic screenshots of one size, all `png`/`jpg`/`webp`/`avif`, lowercase names, in `public/games/<slug>/`, with real sizes and descriptive alt text in `game.json`. Official store badges only once a production listing is live and confirmed (`storeUrlConfirmed`), from the store's own badge kit.

## 3. Integrated approved assets

| Asset                                                             | Status                                                 |
| ----------------------------------------------------------------- | ------------------------------------------------------ |
| Approved brand colours (4)                                        | Integrated as tokens (`src/styles/tokens.css`)         |
| Approved name and slogan                                          | Integrated in code (`src/lib/config/site.ts`)          |
| Approved ZillNeuron logo package                                  | Integrated (W05 brand integration, §1)                 |
| Blockmates app icon                                               | Integrated (W06) — owner-approved                      |
| Blockmates promotional artwork, symbol, social image, screenshots | Integrated (W06) — awaiting visual approval in context |

## 4. Temporary placeholders in use (after W06)

| Where                                                   | Placeholder                                         |
| ------------------------------------------------------- | --------------------------------------------------- |
| Blockmates hero, cards, spotlight, gallery, support hub | **None** — real media                               |
| Blockmates and website legal/support documents          | "In preparation" labels and placeholder pages (W07) |
| Fixture games (tests only, never deployed)              | Labelled placeholders where they have no media      |

## 5. Static media conventions (W03, unchanged)

Everything in `public/` is downloadable by anyone who guesses the URL — even if no page links to it, and even though the repository is private. **Only add files that are approved for public release.**

```
public/
├── brand/                         approved ZillNeuron logo exports (§1)
└── games/<slug>/                  one folder per announced game (slug = content folder name)
    ├── icon/                      app icon, 512 × 512
    ├── logo/                      transparent symbol / logo mark
    ├── artwork/                   key art, spotlight art (4:3), social image (1200 × 630)
    └── screenshots/01-….webp …    authentic screenshots, numbered in gallery order
```

- Lowercase file names, digits and hyphens only; `png`, `jpg`, `webp` or `avif` for game media. `public/brand/` holds the owner-supplied logo package (SVG, PNG, ICO), registered in `src/lib/config/brand-assets.ts`.
- Reference every game file from `content/games/<slug>/game.json` (`media`) with its real `width`, `height` and meaningful `alt` text.
- `pnpm content:validate` **fails** for folders of draft or unknown games, missing referenced files, declared sizes that differ from the file (W06), file content that does not match the extension (W06), symbolic links, unsupported types and files identical to ones in the local `confidential/` folder; it **warns** about unreferenced files (release blockers in `pnpm content:validate:release`).
- Unannounced projects (e.g. Corners) and unapproved artwork must never be placed in `public/` or anywhere in this repository.
