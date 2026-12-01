import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { GameCard } from "@/components/game/GameCard";
import { GameStatus, statusLabels } from "@/components/game/GameStatus";
import { PlatformBadges } from "@/components/game/PlatformBadges";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { Container } from "@/components/layout/Container";
import { PageHeader } from "@/components/layout/PageHeader";
import { AssetPlaceholder } from "@/components/ui/AssetPlaceholder";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { LinkCard } from "@/components/ui/LinkCard";
import { Notice } from "@/components/ui/Notice";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TextLink } from "@/components/ui/TextLink";
import { areDevRoutesEnabled } from "@/lib/config/env";
import { requiredContrastPairs } from "@/lib/config/contrast-pairs";
import { siteConfig } from "@/lib/config/site";
import { getListedGames } from "@/lib/data/games";
import { manrope, spaceGrotesk } from "@/lib/fonts";
import { contrastRatio, meetsAA } from "@/lib/utilities/contrast";
import { parseCustomProperties, resolveToken } from "@/lib/utilities/css-tokens";
import { cx } from "@/lib/utilities/cx";
import { themePresets } from "@/themes/presets";
import type { PublicGameStatus } from "@/lib/data/visibility";
import type { Game } from "@/types/content";

/*
 * DEVELOPMENT-ONLY design system review page (/dev/design-system).
 * Available in `pnpm dev`; returns 404 in production builds unless
 * ZN_ENABLE_DEV_ROUTES=true. Never linked from the public site, noindex.
 */
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Design system review (development)",
  robots: { index: false, follow: false },
};

const samplePlay = "https://play.google.com/store/apps/details?id=com.example.sample";

/** Fictional examples of how status and platforms read together (W04-R02 consistency). */
const platformExamples: { label: string; game: Pick<Game, "lifecycle" | "platforms"> }[] = [
  {
    label: "In development",
    game: {
      lifecycle: "in-development",
      platforms: [
        { platform: "android", status: "coming-soon", showBadge: false, storeUrlConfirmed: false },
        { platform: "ios", status: "testing", showBadge: false, storeUrlConfirmed: false },
      ],
    },
  },
  {
    label: "Staged release (Android live, iOS later)",
    game: {
      lifecycle: "released",
      platforms: [
        {
          platform: "android",
          status: "live",
          storeUrl: samplePlay,
          storeUrlConfirmed: true,
          showBadge: false,
        },
        { platform: "ios", status: "coming-soon", showBadge: false, storeUrlConfirmed: false },
      ],
    },
  },
  {
    label: "Discontinued (platform still marked live)",
    game: {
      lifecycle: "discontinued",
      platforms: [
        {
          platform: "android",
          status: "live",
          storeUrl: samplePlay,
          storeUrlConfirmed: true,
          showBadge: false,
        },
      ],
    },
  },
];

async function loadTheme(file: string, selector: string, base?: Record<string, string>) {
  const css = await readFile(path.join(process.cwd(), "src", "styles", file), "utf8");
  const own = parseCustomProperties(css, selector);
  return { own, base: base ?? {} };
}

function Block({
  id,
  title,
  children,
  note,
}: {
  id: string;
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="border-t border-border py-14">
      <h2 id={id} className="text-h2">
        {title}
      </h2>
      {note ? <p className="mt-3 max-w-3xl text-body text-text-muted">{note}</p> : null}
      <div className="mt-8">{children}</div>
    </section>
  );
}

const brandSwatches = [
  { name: "Deep Black", token: "--zn-brand-deep-black", hex: "#101820" },
  { name: "Neural Slate", token: "--zn-brand-neural-slate", hex: "#263746" },
  { name: "Electric Teal", token: "--zn-brand-electric-teal", hex: "#00C9B7" },
  { name: "Soft White", token: "--zn-brand-soft-white", hex: "#F5F7FA" },
];

const semanticTokens = [
  "--zn-color-bg",
  "--zn-color-bg-secondary",
  "--zn-color-surface",
  "--zn-color-text",
  "--zn-color-text-secondary",
  "--zn-color-text-muted",
  "--zn-color-accent",
  "--zn-color-accent-hover",
  "--zn-color-on-accent",
  "--zn-color-link",
  "--zn-color-border",
  "--zn-color-border-strong",
  "--zn-color-focus",
  "--zn-color-success",
  "--zn-color-warning",
  "--zn-color-error",
  "--zn-color-info",
  "--zn-color-disabled-bg",
  "--zn-color-disabled-text",
];

const typeScale = [
  ["text-display", "Display"],
  ["text-h1", "Heading 1"],
  ["text-h2", "Heading 2"],
  ["text-h3", "Heading 3"],
  ["text-h4", "Heading 4"],
  ["text-body-lg", "Body large"],
  ["text-body", "Body"],
  ["text-body-sm", "Body small"],
  ["text-caption", "Caption"],
  ["text-label", "Label"],
  ["text-nav", "Navigation"],
  ["text-button", "Button"],
] as const;

const spacing = [4, 8, 12, 16, 24, 32, 48, 64, 96, 128];

function ThemeSample({ dataTheme, label }: { dataTheme?: string; label: string }) {
  return (
    <div
      {...(dataTheme ? { "data-theme": dataTheme } : {})}
      className="zn-paper-grid rounded-lg border border-border bg-bg p-6 text-text"
    >
      <p className="text-eyebrow uppercase text-text-muted">{label}</p>
      <h3 className="mt-3 text-h3">Heading on this theme</h3>
      <p className="mt-2 text-body text-text-secondary">
        Secondary text with a <TextLink href="/games">text link</TextLink> and muted{" "}
        <span className="text-text-muted">supporting copy</span>.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <ButtonLink href="/games">Primary</ButtonLink>
        <ButtonLink href="/about" variant="secondary">
          Secondary
        </ButtonLink>
        <StatusBadge label="Info" tone="info" />
        <StatusBadge label="Success" tone="success" />
      </div>
    </div>
  );
}

export default async function DesignSystemPage() {
  if (!areDevRoutesEnabled()) notFound();

  const corporate = await loadTheme("tokens.css", ":root");
  const paper = await loadTheme(
    themePresets["blockmates-paper-light"].cssFile,
    themePresets["blockmates-paper-light"].selector,
    corporate.own,
  );
  const themes = [
    {
      id: "corporate-dark",
      label: themePresets["corporate-dark"].label,
      dataTheme: undefined,
      tokens: corporate,
    },
    {
      id: "blockmates-paper-light",
      label: `${themePresets["blockmates-paper-light"].label} (provisional)`,
      dataTheme: "blockmates-paper-light",
      tokens: paper,
    },
  ];
  const games = await getListedGames();

  return (
    <div className={cx(spaceGrotesk.variable, manrope.variable)}>
      <Container size="wide" className="py-14">
        <p className="text-eyebrow uppercase text-link">Development only · not a public page</p>
        <h1 className="mt-4 text-h1">Design system review</h1>
        <p className="mt-4 max-w-3xl text-body-lg text-text-secondary">
          Live components and tokens for owner review. Brand colors are approved; supplementary shades,
          typography, and the Blockmates theme are provisional. The logo is a placeholder until the approved
          export is supplied.
        </p>

        <Block id="ds-brand" title="Approved brand palette">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {brandSwatches.map((s) => (
              <li key={s.token} className="overflow-hidden rounded-lg border border-border">
                <div className="h-24" style={{ backgroundColor: `var(${s.token})` }} />
                <div className="bg-surface p-4">
                  <p className="text-label text-text">{s.name}</p>
                  <p className="text-body-sm text-text-muted">
                    {s.hex} · <code>{s.token}</code>
                  </p>
                  <p className="mt-1 text-caption text-success">Approved</p>
                </div>
              </li>
            ))}
          </ul>
        </Block>

        <Block
          id="ds-semantic"
          title="Semantic tokens & measured contrast"
          note="Values are read from the actual CSS token files. Ratios use the WCAG 2.x formula; AA requires 4.5:1 for text and 3:1 for UI indicators."
        >
          <div className="grid gap-10 xl:grid-cols-2">
            {themes.map((theme) => (
              <div key={theme.id}>
                <h3 className="text-h4">{theme.label}</h3>
                <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {semanticTokens.map((token) => {
                    const value = resolveToken(token, theme.tokens.own, theme.tokens.base);
                    return (
                      <li key={token} className="flex items-center gap-3 rounded-md border border-border p-2">
                        <span
                          aria-hidden="true"
                          className="size-8 shrink-0 rounded-sm border border-border-strong"
                          style={{ backgroundColor: value }}
                        />
                        <span className="min-w-0 text-caption">
                          <span className="block truncate text-text">{token.replace("--zn-color-", "")}</span>
                          <span className="text-text-muted">{value}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <table className="mt-6 w-full text-left text-body-sm">
                  <caption className="sr-only">Contrast checks for {theme.label}</caption>
                  <thead className="text-text-muted">
                    <tr>
                      <th scope="col" className="py-2 font-semibold">
                        Usage
                      </th>
                      <th scope="col" className="py-2 font-semibold">
                        Ratio
                      </th>
                      <th scope="col" className="py-2 font-semibold">
                        AA
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {requiredContrastPairs.map((pair) => {
                      const fg = resolveToken(pair.foreground, theme.tokens.own, theme.tokens.base);
                      const bg = resolveToken(pair.background, theme.tokens.own, theme.tokens.base);
                      const ratio = fg && bg ? contrastRatio(fg, bg) : 0;
                      const pass = meetsAA(ratio, pair.kind);
                      return (
                        <tr key={`${pair.foreground}-${pair.background}`} className="border-t border-border">
                          <td className="py-2 pr-4 text-text-secondary">{pair.usage}</td>
                          <td className="py-2 pr-4 tabular-nums text-text">{ratio.toFixed(2)}:1</td>
                          <td className={cx("py-2", pass ? "text-success" : "text-error")}>
                            {pass ? "Pass" : "Fail"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
          <p className="mt-6 max-w-3xl text-body-sm text-text-muted">
            Electric Teal on Soft White measures {contrastRatio("#00C9B7", "#F5F7FA").toFixed(2)}:1 and must
            not be used for text or icons on light backgrounds; use Teal Ink #007A70 (
            {contrastRatio("#007A70", "#F5F7FA").toFixed(2)}:1) instead.
          </p>
        </Block>

        <Block
          id="ds-type"
          title="Typography"
          note="W05 recommendation: keep Sora (headings) + Inter (body) — Sora gives the studio a confident geometric voice, Inter keeps long text comfortable. Space Grotesk and Manrope remain loaded on this page only, for comparison. All are SIL Open Font License 1.1, self-hosted. The logo wordmark is an image and is unaffected."
        >
          <div className="space-y-5">
            {typeScale.map(([cls, label]) => (
              <div
                key={cls}
                className="grid items-baseline gap-2 border-b border-border pb-4 md:grid-cols-[12rem_1fr]"
              >
                <p className="text-caption text-text-muted">
                  {label} · <code>{cls}</code>
                </p>
                <p
                  className={cx(
                    cls,
                    cls.startsWith("text-h") || cls === "text-display" ? "font-heading" : "font-body",
                  )}
                >
                  {cls === "text-display" || cls === "text-h1"
                    ? siteConfig.slogan
                    : "Guide every block to its target."}
                </p>
              </div>
            ))}
          </div>
          <h3 className="mt-12 text-h4">Heading font candidates</h3>
          <ul className="mt-4 grid gap-4 lg:grid-cols-3">
            {[
              { name: "Sora (current proposal)", family: "var(--font-sora)" },
              { name: "Space Grotesk", family: "var(--font-space-grotesk)" },
              { name: "Manrope", family: "var(--font-manrope)" },
            ].map((font) => (
              <li key={font.name}>
                <Card>
                  <p className="text-caption text-text-muted">{font.name}</p>
                  <p className="mt-3 text-h3" style={{ fontFamily: font.family }}>
                    {siteConfig.slogan}
                  </p>
                  <p className="mt-3 font-body text-body text-text-secondary">
                    Body text in Inter for comparison: plan every move before you make it.
                  </p>
                </Card>
              </li>
            ))}
          </ul>
        </Block>

        <Block
          id="ds-actions"
          title="Buttons & links"
          note="Tab through this section to review focus indicators."
        >
          <div className="flex flex-wrap items-center gap-4">
            <ButtonLink href="/games">Primary button</ButtonLink>
            <ButtonLink href="/about" variant="secondary">
              Secondary button
            </ButtonLink>
            <Button disabled>Disabled button</Button>
            <TextLink href="/support">Text link</TextLink>
          </div>
        </Block>

        <Block
          id="ds-badges"
          title="Status badges & platforms"
          note="Status is always written out; color is never the only signal."
        >
          <div className="flex flex-wrap gap-3">
            {(Object.keys(statusLabels) as PublicGameStatus[]).map((status) => (
              <GameStatus key={status} status={status} />
            ))}
          </div>
          <dl className="mt-8 space-y-5">
            {platformExamples.map((example) => (
              <div key={example.label} className="grid items-center gap-2 md:grid-cols-[18rem_1fr]">
                <dt className="text-body-sm text-text-muted">{example.label}</dt>
                <dd className="flex flex-wrap items-center gap-3">
                  <GameStatus game={example.game} />
                  <PlatformBadges game={example.game} />
                </dd>
              </div>
            ))}
          </dl>
        </Block>

        <Block
          id="ds-w05"
          title="Page building blocks (W05)"
          note="PageHeader opens every company page (one accent eyebrow, h1, lead). Section headings use h2 size on marketing pages and the compact h3 size on reading pages. LinkCard has one stretched link; Notice states unfinished or not-yet-operational items in words."
        >
          <div className="overflow-hidden rounded-lg border border-border">
            <PageHeader
              headingLevel={2}
              eyebrow="Eyebrow"
              title="Page title"
              lead={<p>Lead paragraph: one or two sentences introducing the page.</p>}
              className="border-b-0"
            />
          </div>
          <div className="mt-10 grid gap-10 lg:grid-cols-2">
            <SectionHeading title="Section heading (default)" description="Marketing sections." />
            <SectionHeading size="compact" title="Section heading (compact)" description="Reading pages." />
          </div>
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            <LinkCard
              href="/games"
              title="Link card"
              description="One destination; the whole card is clickable."
            />
            <Notice title="Notice — pending">
              <p>Something that is not available yet, said plainly.</p>
            </Notice>
            <Notice title="Notice — info" tone="info">
              <p>Neutral supporting information.</p>
            </Notice>
          </div>
        </Block>

        <Block
          id="ds-logo-slots"
          title="Logo (approved exports)"
          note="Owner-supplied exports from public/brand (docs/asset-inventory.md), rendered at a fixed height with their own aspect ratio. Header and mobile menu: zillneuron-compact-dark.svg, 26 / 32 / 36 px tall (below 380 px / from 380 px / from 640 px). Footer: zillneuron-horizontal-dark.svg, 40 px tall. Never stretched, recoloured, rotated or redrawn."
        >
          <div className="flex flex-wrap items-center gap-10">
            <div>
              <p className="mb-2 text-caption text-text-muted">Header</p>
              <BrandLogo variant="compactHorizontal" size="header" />
            </div>
            <div>
              <p className="mb-2 text-caption text-text-muted">Footer</p>
              <BrandLogo variant="horizontal" size="footer" />
            </div>
          </div>
        </Block>

        <Block id="ds-cards" title="Cards & placeholders">
          <div className="grid gap-6 lg:grid-cols-3">
            {games.map((game) => (
              <GameCard key={game.internalId} game={game} />
            ))}
            <Card>
              <h3 className="text-h4">Basic card</h3>
              <p className="mt-2 text-body text-text-secondary">
                Surface, thin border, no glow or glass effects.
              </p>
            </Card>
            <AssetPlaceholder label="Approved asset not yet supplied" aspectRatio="16 / 9" />
          </div>
        </Block>

        <Block id="ds-spacing" title="Spacing scale (4px base)">
          <ul className="space-y-2">
            {spacing.map((px) => (
              <li key={px} className="flex items-center gap-4">
                <span className="w-14 text-caption tabular-nums text-text-muted">{px}px</span>
                <span aria-hidden="true" className="h-3 rounded-sm bg-accent" style={{ width: `${px}px` }} />
              </li>
            ))}
          </ul>
        </Block>

        <Block
          id="ds-layout"
          title="Containers & breakpoints"
          note="Containers: content 1200px (page content, header and footer since W05) · wide 1440px · reading 720px (legal documents), with fluid 16–32px gutters. Breakpoints (mobile-first): sm 640 · md 768 · lg 1024 · xl 1280 · 2xl 1536."
        >
          <div className="space-y-3">
            {[
              ["max-w-reading", "Reading — 720px"],
              ["max-w-content", "Content — 1200px"],
              ["max-w-wide", "Wide — 1440px"],
            ].map(([cls, label]) => (
              <div
                key={cls}
                className={cx(
                  "rounded-md border border-dashed border-border-strong p-3 text-body-sm text-text-secondary",
                  cls,
                )}
              >
                {label}
              </div>
            ))}
          </div>
        </Block>

        <Block
          id="ds-themes"
          title="Themes"
          note="Game themes apply only to the game content area; the shared header and footer stay on the corporate theme."
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <ThemeSample label="ZillNeuron Corporate Dark" />
            <ThemeSample label="Blockmates Paper Light — provisional" dataTheme="blockmates-paper-light" />
          </div>
        </Block>
      </Container>
    </div>
  );
}
