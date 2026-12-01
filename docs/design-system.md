# Design system

Live review page: `http://localhost:3000/dev/design-system` (development only; returns 404 in production builds unless `ZN_ENABLE_DEV_ROUTES=true` is set for local tests).
Status legend: **Approved** = owner-approved brand decision · **Provisional** = W02/W05 proposal awaiting visual approval.

> **W05 (2026-12-01):** refined visual direction for the public company pages — see [§10](#10-w05-refinements-company-pages). Brand colors unchanged; Sora + Inter retained.
>
> **W06 (2026-12-02):** game landing-page template and Blockmates Paper Light refined from the supplied media — see [§11](#11-w06-game-landing-pages-and-blockmates). Corporate header, footer, palette and homepage layout unchanged.

## 1. Brand colors — Approved

| Name          | Hex       | Token                      |
| ------------- | --------- | -------------------------- |
| Deep Black    | `#101820` | `--zn-brand-deep-black`    |
| Neural Slate  | `#263746` | `--zn-brand-neural-slate`  |
| Electric Teal | `#00C9B7` | `--zn-brand-electric-teal` |
| Soft White    | `#F5F7FA` | `--zn-brand-soft-white`    |

Do not change these values. A unit test asserts them.

## 2. Semantic tokens

Defined in `src/styles/tokens.css` (corporate, default) and overridden per game theme. Tailwind utilities map to them in `src/styles/globals.css` (Tailwind's default palette, fonts and type sizes are disabled so only tokens can be used).

| Token (`--zn-color-*`)                   | Corporate Dark                                | Purpose                              |
| ---------------------------------------- | --------------------------------------------- | ------------------------------------ |
| `bg`                                     | `#101820` (Deep Black)                        | Primary background                   |
| `bg-secondary`                           | `#263746` (Neural Slate)                      | Secondary sections                   |
| `surface`                                | `#18232E` _(provisional)_                     | Elevated surfaces, cards             |
| `text`                                   | `#F5F7FA` (Soft White)                        | Primary text                         |
| `text-secondary`                         | `#D3DAE1` _(provisional)_                     | Secondary text                       |
| `text-muted`                             | `#A7B3BF` _(provisional, W01)_                | Muted text                           |
| `accent` / `accent-hover`                | `#00C9B7` / `#33D4C5`                         | Accent, primary buttons              |
| `on-accent`                              | `#101820`                                     | Text on accent (never white on teal) |
| `link`                                   | `#00C9B7`                                     | Links on dark                        |
| `border` / `border-strong`               | `#2C3D4D` / `#5B7085`                         | Decorative / control borders         |
| `focus`                                  | `#00C9B7`                                     | Focus outline                        |
| `success` / `warning` / `error` / `info` | `#5DD39E` / `#F2C14E` / `#FF8A80` / `#7CC4FF` | Status                               |
| `disabled-bg` / `disabled-text`          | `#1F2B36` / `#6B7A88`                         | Disabled controls                    |
| `--zn-brand-teal-ink`                    | `#007A70` _(provisional, W01)_                | Teal for text on light backgrounds   |

### Measured contrast (WCAG 2.x formula; verified by `tests/unit/theme-contrast.test.ts`)

Corporate Dark: Soft White on Deep Black **16.67:1** · on Neural Slate **11.39:1** · muted on Deep Black **8.39:1**, on Slate **5.73:1** · Electric Teal on Deep Black **8.55:1**, on Slate **5.85:1** · Deep Black on Teal (button label) **8.55:1**.

⚠️ **Electric Teal on Soft White = 1.95:1 — fails** for text and for UI components (3:1). Use Teal Ink `#007A70` (4.64:1 on Blockmates cream, 4.87:1 on Soft White) on light backgrounds. White on teal also fails — teal buttons always use Deep Black labels.

All 21 required token pairs pass AA in both themes (full table on the review page).

## 3. Typography — Provisional (W05 recommendation: keep)

- **Headings: Sora** (variable 100–800). **Body: Inter** (variable 100–900).
- **W05 review:** retained. Reviewed in the browser on all company pages: Sora gives headings a confident, geometric, slightly playful voice that suits a game studio without looking like a tech dashboard; Inter stays comfortable for long text and small UI labels. Space Grotesk reads more "tech product"; Manrope is softer but less distinctive. No new font dependency was added.
- Compared on the review page: Space Grotesk and Manrope (alternative heading candidates).
- All four are **SIL Open Font License 1.1** — free for commercial web use; license texts are in `src/styles/fonts/*/OFL.txt`.
- Served locally through `next/font/local` (Latin subset woff2, preloaded, `font-display: swap`, metric-adjusted fallback). No requests to Google Fonts or other font CDNs.
- The logo wordmark is an image asset and is not affected. Final choice depends on the wordmark font (not yet identified) and owner approval.

| Utility        | Size                           | Line height | Use              |
| -------------- | ------------------------------ | ----------- | ---------------- |
| `text-display` | 44 → 80 px (fluid)             | 1.04        | Homepage hero    |
| `text-h1`      | 36 → 56 px                     | 1.1         | Page titles      |
| `text-h2`      | 28 → 40 px                     | 1.15        | Section titles   |
| `text-h3`      | 22 → 28 px                     | 1.25        | Sub-sections     |
| `text-h4`      | 20 px                          | 1.3         | Card titles      |
| `text-body-lg` | 18 → 20 px                     | 1.6         | Lead paragraphs  |
| `text-body`    | 16 px                          | 1.65        | Body             |
| `text-body-sm` | 14 px                          | 1.55        | Secondary text   |
| `text-caption` | 13 px                          | 1.45        | Captions, footer |
| `text-label`   | 14 px / 600                    | 1.3         | Labels, badges   |
| `text-nav`     | 15 px / 500                    | 1.3         | Navigation       |
| `text-button`  | 16 px / 600                    | 1.25        | Buttons          |
| `text-eyebrow` | 13 px / 600, uppercase, 0.12em | 1.3         | Section eyebrows |

Type roles (W05): hero heading `text-display` (homepage only) · page heading `text-h1` (`PageHeader`) · section heading `text-h2` on marketing pages, `text-h3` (`SectionHeading size="compact"`) on reading pages · card title `text-h4` · body `text-body`, lead `text-body-lg` · supporting `text-body-sm` · captions/footer legal line `text-caption` · navigation `text-nav` · buttons `text-button` · legal and support documents: `ReadingLayout` at 720 px with `text-body-lg`.

## 4. Spacing, layout, breakpoints

- Spacing: Tailwind's 4 px base (`p-1` = 4 px). Scale used: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.
- Section rhythm: `section-y` utility = 64 → 128 px (fluid); **W05** `section-y-compact` = 48 → 80 px (`Section spacing="compact"`) for page bodies under a `PageHeader` and the homepage featured section. Gutters: `gutter-x` = 16 → 32 px.
- Containers: `max-w-content` 1200 px (default — **W05: also header and footer**, so the logo aligns with page content), `max-w-wide` 1440 px (available; design-system page), `max-w-reading` 720 px (legal documents). Company page bodies use the content container with a `max-w-3xl` text column, aligned with the page title.
- Breakpoints (Tailwind defaults, mobile-first): `sm` 640, `md` 768, `lg` 1024 (desktop navigation appears), `xl` 1280, `2xl` 1536.
- Radius: 6 px (`sm`), 8 px (`md`, controls), 16 px (`lg`, cards). One restrained shadow (`shadow-raised`, menus only). No glassmorphism, neon or glow.

## 5. Components

| Group  | Components                                                                                                                                                                                                                                 |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Layout | `PageHeader` (W05), `Container`, `Section`, `SiteHeader`, `SiteFooter`, `NavLink`, `GamesMenu` (desktop disclosure), `MobileNav` (native modal dialog), `SkipLink`, `ReadingLayout`, `BrandLogo`, `PrototypeNotice`                        |
| UI     | `LinkCard` (W05), `Notice` (W05), `ButtonLink` / `Button` (primary, secondary, disabled), `TextLink`, `SectionHeading`, `StatusBadge`, `Card`, `ResponsiveImage`, `AssetPlaceholder`, icons, `NeuralBackdrop` (decorative)                 |
| Game   | `GameGrid` (W05), `GameCard`, `GameSpotlight`, `FeaturedGames`, `UpcomingGames`, `GameHero`, `GameplaySection` (W06), `GameStatus`, `PlatformBadges`, `GameFeatureSection`, `ScreenshotGallery` (W06: strip + viewer), `GameResourceLinks` |
| Blocks | `HomeHero`, `AboutIntro`, `SupportDirectory` (W05), `PlaceholderPage`                                                                                                                                                                      |

All components take typed data props (from the storage-independent content model, `src/types/content.ts`), use tokens only, and are Server Components except `NavLink`, `GamesMenu` and `MobileNav`.

## 6. Theme mechanism

- A theme preset = a set of `--zn-color-*` (and `--zn-game-*`) custom properties.
- Corporate Dark is the default (`:root`). Game presets are scoped to `[data-theme="…"]` and applied to the **game content area only** by `src/app/(site)/games/[slug]/layout.tsx`. Header and footer sit outside it and stay corporate.
- Registry: `src/themes/presets.ts`. Adding a game theme = one CSS file + one registry entry + contrast test coverage (automatic).
- A game chooses a preset in `content/games/<slug>/game.json` (`appearance.themePreset`) — free-form colors, CSS, HTML or scripts are not accepted.

### Blockmates Paper Light — Provisional (refined in W06)

W06 replaced the W02 guesses with colors sampled from the supplied authentic captures and key art (see §11). Still provisional until the owner approves the W06 visual review.

## 7. Accessibility guidelines

- Semantic landmarks (`header`, `nav[aria-label]`, `main#main-content`, `footer`), one `h1` per page, ordered headings, skip link.
- Visible 2 px focus outline (`--zn-color-focus`) on every interactive element.
- Touch targets ≥ 44 × 44 px for primary controls.
- Status never by color alone (badges always include text).
- Links underlined in body text.
- Mobile menu: native `<dialog>` (focus contained, Escape closes, focus returns to the button, closes on navigation), `aria-expanded` on the trigger.
- Desktop Games menu: button with `aria-expanded`/`aria-controls`; Escape closes and restores focus; closes on outside click or focus leaving.
- `prefers-reduced-motion` disables transitions/animations. The decorative backdrop is static and hidden below 768 px.
- Placeholders are announced as "Placeholder: … (approved asset pending)".

## 8. Asset handling rules

- Approved logo exports live in `public/brand/` (source-controlled) and are registered in `src/lib/config/brand-assets.ts`. They are never generated, redrawn, recolored, rotated, cropped, stretched or animated, and are not editable through the CMS.
- Until supplied, `BrandLogo` renders a dashed, text-only placeholder labeled "Logo placeholder" (no symbol, no two-tone wordmark imitation).
- Images render in fixed aspect-ratio frames (`object-cover`/`contain`) — never distorted.
- No fabricated game icons, logos or screenshots; missing game media shows labeled placeholders.
- Official store badges are added only for live store listings, following each store's badge guidelines.

## 9. Provisional decisions awaiting approval

1. Typography pairing (Sora + Inter).
2. Supplementary corporate shades (surface, text-secondary, borders, status colors).
3. Homepage composition (hero with slogan as `h1`, single-game spotlight, About section with name meaning).
4. Blockmates Paper Light palette and paper-grid treatment (W06 values, §11).
5. All homepage and Blockmates copy.
6. Neural-network backdrop decoration (static, low-contrast).

## 10. W05 refinements (company pages)

**Direction:** one coherent evolution of the W02 corporate dark design — calmer, better aligned, and more editorial — rather than a redesign. The studio reads as a game studio through the slogan-led hero, the game spotlight that previews each game's own theme, and plain, warm copy; not through decoration.

| Area             | W05 decision                                                                                                                                                                                                                                                                                                    |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alignment        | Header, footer and page content share the 1200 px container: the logo, page titles and section content start on the same line.                                                                                                                                                                                  |
| Hero             | Slogan is the `h1`; the logo is **not repeated** below the header. Shorter vertical padding so the featured game starts within the first laptop viewport. Genre list labelled "Genres we explore". The neural backdrop is unchanged (static, 60 % opacity, hidden below 768 px) and is never a logo substitute. |
| Page headers     | `PageHeader` on About, Games, Upcoming, Support and Contact: one teal eyebrow (the only accent label per page), `text-h1` title, lead paragraph, hairline below.                                                                                                                                                |
| Teal usage       | Reserved for primary buttons, links, the page eyebrow and status accents. Section eyebrows are muted.                                                                                                                                                                                                           |
| Empty states     | Collections are hidden when empty (no empty "Available now" heading). A short sentence is shown only when the whole portfolio is empty.                                                                                                                                                                         |
| Operational gaps | `Notice` (dashed) says plainly what is not available yet (e.g. "Business email: being set up"); placeholder resources are tagged "In preparation".                                                                                                                                                              |
| Cards            | `GameCard` unchanged (one stretched link, no nested controls). `LinkCard` for onward links. Support entries list resources as rows with a status tag.                                                                                                                                                           |
| Reading pages    | Markdown `variant="editorial"`: sections separated by hairlines; a list whose items start with **Bold title.** renders as a two-column card grid (About "Our approach", Support "Where to find help").                                                                                                          |
| Footer           | Brand (logo slot, slogan, one-line description) + Explore (content) + Support and Legal (code, always present) + Follow (only with verified social URLs). Two link columns per row on phones. Copyright = build year, no legal-entity suffix.                                                                   |
| Motion           | Unchanged: colour/underline transitions ≤ 220 ms, a 2 px arrow nudge on link cards; all disabled by `prefers-reduced-motion`. No new animation.                                                                                                                                                                 |

**Logo (W05 brand integration):** header and mobile menu use `zillneuron-compact-dark.svg` at 26 / 32 / 36 px tall (below 380 px / from 380 px / from 640 px wide); the footer uses `zillneuron-horizontal-dark.svg` at 40 px. Fixed height, automatic width, `max-w-none shrink-0` so a narrow header row can never squeeze it. The header gap is 16 px on phones, 24 px from 640 px. Icons: `favicon.ico`, `icon.png`, `apple-icon.png`. Details: `docs/asset-inventory.md`.

**Awaiting owner visual approval:** all of the above, the W05 screenshots (`Claude outputs/W05 visual review/`), and the items in §9.

## 11. W06 game landing pages and Blockmates

**One template for every game** (`src/app/(site)/games/[slug]/page.tsx`): hero → the sections listed in `appearance.sections`, in that order (`description`, `gameplay`, `features`, `screenshots`, `faq`) → permanent Support & legal links. No per-game page or `slug === …` branch exists (a unit test scans for it). Game differences come only from `game.json` content, media and the theme preset.

| Part                         | Behaviour                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Hero (`GameHero`)            | Breadcrumb · app icon (`media.icon`, 56/64 px, rounded) beside the status badge · **text `h1`** (artwork never replaces the heading) · subtitle · `shortDescription` · platforms + honest availability note. Key art (`media.hero`) at **its own aspect ratio**: a portrait image sits in a 19 rem column beside the text (≈ 488 px hero at 1440 × 900); a landscape image takes half the width. Phones show the text first, then the art limited to 15 rem (17 rem from 640 px). A faint board grid fades out behind the art (`.zn-paper-grid`, masked pseudo-element).                                     |
| Gameplay (`GameplaySection`) | Eyebrow "How it plays", heading from `gameplayTitle` (default "How it plays"), `gameplay` text. The transparent logo mark (`media.logo`) sits beside it as a decorative illustration (`alt=""`), above the text on phones.                                                                                                                                                                                                                                                                                                                                                                                   |
| Features                     | Content list; two columns from 640 px, three from 1024 px when there are five or more features. Small CSS block markers (block color, ink outline, offset shadow) — no game artwork is imitated.                                                                                                                                                                                                                                                                                                                                                                                                             |
| Screenshots                  | Contained horizontal strip with scroll-snap: ≈ 4 frames at 1440, 2.5 on tablets, 1.5 on phones (the next frame peeks). Previous/next buttons (44 px, disabled at the ends) scroll one view; touch, trackpad and keyboard work too. No autoplay. Each frame keeps the file's aspect ratio (complete capture). Selecting a frame opens a native modal `<dialog>` viewer: Escape or the backdrop closes it, arrow keys and buttons step through, the caption is the alt text, focus returns to the frame, the page does not scroll behind it. Frames are lazy-loaded; the viewer loads only the image it shows. |
| Support & legal              | Compact secondary section; each link shows "In preparation" while its document is a placeholder (same rule as the company support hub).                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Trailer                      | Supported in content; never shown as an empty placeholder. Blockmates has none.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

**Paper Light values (sampled, W06):** page `#f9f1dc` (the key-art paper, so the art has no visible edge), alternate sections `#f1e3c6`, surfaces `#fffaee`; text `#33261b` / `#4a3a2b` / muted `#64513f`; accent and links `#2a6072` (a darkened shade of the game's blue block; white on it 7.0:1); borders `#dccaa8` / `#5a4633`; decorative only: block red `#d55c3e`, blue `#629bac`, yellow `#f4b930`, green `#a4ab52`, ink `#483828`. All required text pairs meet WCAG AA (unit-tested). The in-game peach paper (`#fbdaa7`) and the original `MainBackground` texture are **not** used for website surfaces.

**Typography:** no licensed Kalam (or other handwritten) font is available in the project or the media package, so none was added and no external font request was introduced. Game headings use the corporate Sora; body text Inter. The handwritten style appears only inside the supplied artwork and authentic captures, which are shown unchanged. The Blockmates wordmark is never recreated in a font.

**Corporate integration:** the homepage spotlight shows `media.promo` (1600 × 1200) edge to edge in a 1.2 : 1 column, uncropped; game cards show `media.promo` above the icon and title (decorative; the title link names the card); the support hub shows the app icon beside each game. Header, footer, palette, homepage hero and section order are unchanged.

**Image loading (measured, see the W06 report):** key art and screenshots are browser-managed (lazy, no preload). Preloading the portrait art made it compete with the fonts on phones, where the largest element is the intro text. The homepage spotlight art and the first card of `/games` and `/games/upcoming` load eagerly (they start in the first viewport); the spotlight art also has high fetch priority (it is the homepage's largest element).

**Awaiting owner visual approval:** everything in this section and `Claude outputs/W06 visual review/`.
