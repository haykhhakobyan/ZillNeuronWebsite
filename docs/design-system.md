# Design system

Live review page: `http://localhost:3000/dev/design-system` (development only).
Status legend: **Approved** = owner-approved brand decision · **Provisional** = W02 proposal awaiting visual approval.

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

## 3. Typography — Provisional

- **Headings: Sora** (variable 100–800). **Body: Inter** (variable 100–900).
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

## 4. Spacing, layout, breakpoints

- Spacing: Tailwind's 4 px base (`p-1` = 4 px). Scale used: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.
- Section rhythm: `section-y` utility = 64 → 128 px (fluid). Gutters: `gutter-x` = 16 → 32 px.
- Containers: `max-w-content` 1200 px (default), `max-w-wide` 1440 px (header/footer/hero art), `max-w-reading` 720 px (legal/reading).
- Breakpoints (Tailwind defaults, mobile-first): `sm` 640, `md` 768, `lg` 1024 (desktop navigation appears), `xl` 1280, `2xl` 1536.
- Radius: 6 px (`sm`), 8 px (`md`, controls), 16 px (`lg`, cards). One restrained shadow (`shadow-raised`, menus only). No glassmorphism, neon or glow.

## 5. Components

| Group  | Components                                                                                                                                                                                      |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Layout | `Container`, `Section`, `SiteHeader`, `SiteFooter`, `NavLink`, `GamesMenu` (desktop disclosure), `MobileNav` (native modal dialog), `SkipLink`, `ReadingLayout`, `BrandLogo`, `PrototypeNotice` |
| UI     | `ButtonLink` / `Button` (primary, secondary, disabled), `TextLink`, `SectionHeading`, `StatusBadge`, `Card`, `ResponsiveImage`, `AssetPlaceholder`, icons, `NeuralBackdrop` (decorative)        |
| Game   | `GameCard`, `GameSpotlight`, `FeaturedGames`, `UpcomingGames`, `GameHero`, `GameStatus`, `PlatformBadges`, `GameFeatureSection`, `ScreenshotGallery` (static grid), `GameResourceLinks`         |
| Blocks | `HomeHero`, `AboutIntro`, `PlaceholderPage`                                                                                                                                                     |

All components take typed data props (from the storage-independent content model, `src/types/content.ts`), use tokens only, and are Server Components except `NavLink`, `GamesMenu` and `MobileNav`.

## 6. Theme mechanism

- A theme preset = a set of `--zn-color-*` (and `--zn-game-*`) custom properties.
- Corporate Dark is the default (`:root`). Game presets are scoped to `[data-theme="…"]` and applied to the **game content area only** by `src/app/(site)/games/[slug]/layout.tsx`. Header and footer sit outside it and stay corporate.
- Registry: `src/themes/presets.ts`. Adding a game theme = one CSS file + one registry entry + contrast test coverage (automatic).
- A game chooses a preset in `content/games/<slug>/game.json` (`appearance.themePreset`) — free-form colors, CSS, HTML or scripts are not accepted.

### Blockmates Paper Light — Provisional

Warm cream paper (`#F7F1E3`), dark ink text (`#2A2420`), marker-blue accent (`#1F5FAD`), a subtle paper grid, and decorative block colors (red, yellow, green, blue) for markers only. These are **not** the game's approved palette; replace them with values from approved Blockmates assets.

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
4. Blockmates Paper Light palette and paper-grid treatment.
5. All homepage and Blockmates copy.
6. Neural-network backdrop decoration (static, low-contrast).
