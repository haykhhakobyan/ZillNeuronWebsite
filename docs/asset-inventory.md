# Asset inventory (W02, updated W03 2026-11-30)

**W03 re-check (2026-11-30):** the project folder on the owner's PC still contains no `public/` folder and no brand or game assets. Nothing changed below.

The project folder was inspected on 2026-11-30. It contained only `Claude outputs/W01-ZillNeuron-Architecture-Report.md` — **no brand or game assets were supplied**. Nothing has been generated to replace them.

## Integrated approved assets

| Asset                     | Status                                         |
| ------------------------- | ---------------------------------------------- |
| Approved brand colors (4) | Integrated as tokens (`src/styles/tokens.css`) |
| Approved name and slogan  | Integrated (`src/lib/config/site.ts`)          |
| Approved logo files       | **None available**                             |

## Temporary placeholders in use

| Where                        | Placeholder                                                          |
| ---------------------------- | -------------------------------------------------------------------- |
| Header, mobile menu          | Dashed box with plain text "ZillNeuron" (compact logo pending)       |
| Homepage hero                | Dashed box "ZillNeuron — Logo placeholder — approved export pending" |
| Footer                       | Dashed box "ZillNeuron — Logo placeholder"                           |
| Featured game art (homepage) | "Placeholder — Blockmates: Logic Puzzle key art"                     |
| Blockmates hero art          | "Placeholder — Blockmates key art or gameplay capture" (9:16)        |
| Blockmates screenshots (×4)  | "Placeholder — Blockmates screenshot 1–4" (9:19.5)                   |
| Game card icon               | "Temp" (square)                                                      |
| Favicon / app icons          | **None** (browser requests `/favicon.ico` → 404)                     |
| Blockmates theme colors      | Provisional palette, not taken from game assets                      |

## Required before final visual approval

| Asset                                                       | Format                                                                        | Used for                    |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------- |
| Horizontal logo **without** slogan, dark-background version | SVG (+ transparent PNG @2x)                                                   | Homepage hero, footer       |
| Compact horizontal logo, dark background                    | SVG                                                                           | Header, mobile menu         |
| Standalone rotated Neural Z/N symbol                        | SVG                                                                           | Favicon and app-icon source |
| Favicon set                                                 | `favicon.ico` (32), `icon.png` 512, `apple-icon.png` 180, optional `icon.svg` | Browser tabs, bookmarks     |
| Wordmark font name and license                              | —                                                                             | Typography decision         |
| Blockmates app icon                                         | PNG 512 × 512                                                                 | Game card, hero             |
| Blockmates logo / title art                                 | Transparent PNG or SVG                                                        | Game hero                   |
| Blockmates key art or a representative capture              | PNG/JPG, ≥ 1080 × 1920 (portrait) or ≥ 1920 × 1080                            | Hero, homepage spotlight    |
| Blockmates screenshots (4–8, approved for public use)       | PNG/JPG, portrait ≥ 1080 × 1920                                               | Screenshot gallery          |
| Blockmates palette values (paper, ink, block colors)        | Hex list                                                                      | Final Blockmates theme      |

## May be supplied later

| Asset                                                                              | Milestone                                     |
| ---------------------------------------------------------------------------------- | --------------------------------------------- |
| Horizontal logo with slogan, vertical composition                                  | W05 (if used)                                 |
| Light-background and monochrome logo variants                                      | W05–W07 (light contexts, print, social)       |
| Company social sharing image (1200 × 630)                                          | W05                                           |
| Blockmates social sharing image (1200 × 630)                                       | W06                                           |
| Blockmates feature graphic (1024 × 500)                                            | W06                                           |
| Blockmates gameplay trailer (public YouTube video id)                              | W06+ (optional)                               |
| Blockmates display font (only if the game uses one and its license allows web use) | W06                                           |
| Official Google Play badge (download from Google at implementation)                | W06, only once the production listing is live |
| App Store badge                                                                    | Deferred with iOS                             |

## How to add an approved logo

1. Copy the approved file, unchanged, into `public/brand/` (e.g. `zillneuron-compact-dark.svg`).
2. Register it in `src/lib/config/brand-assets.ts` with its exact intrinsic `width`/`height` and `alt` ("ZillNeuron").
3. `BrandLogo` automatically switches from the placeholder to the asset, preserving its aspect ratio.

## Static media conventions (W03)

Everything in `public/` is downloadable by anyone who guesses the URL — even if no page links to it, and even though the repository is private. **Only add files that are approved for public release.**

```
public/
├── brand/                         approved ZillNeuron logo exports (see above)
└── games/<slug>/                  one folder per announced game (slug = content folder name)
    ├── icon.png                   app icon, 512 × 512
    ├── logo.png                   title art (transparent)
    ├── hero.jpg                   key art / representative capture
    ├── promo.jpg                  feature graphic (optional)
    ├── social.jpg                 social sharing image, 1200 × 630 (optional)
    └── screenshots/01.png …       approved screenshots, numbered
```

- Lowercase file names, digits and hyphens only; `png`, `jpg`, `webp` or `avif` (no SVG for game media).
- Reference every file from `content/games/<slug>/game.json` (`media`) with its real `width`, `height` and meaningful `alt` text.
- `pnpm content:validate` **fails** when `public/games/` contains a folder for a draft or unknown game, when a draft game references public media, when a referenced file is missing, for symbolic links and unsupported file types, and when a file is identical to one in the local `confidential/` folder; it **warns** about unreferenced files (release blockers in `pnpm content:validate:release`).
- Unannounced projects (e.g. Corners) and unapproved artwork must never be placed in `public/` or anywhere in this repository.
