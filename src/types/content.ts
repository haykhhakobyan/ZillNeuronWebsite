/**
 * Content domain model (W03).
 *
 * These are the types pages and components work with. They are deliberately
 * independent of the storage format: today they are produced by the
 * file-based provider (`src/lib/content/`), which validates JSON and Markdown
 * from `content/`. A future CMS adapter would map its records onto the same
 * types, so pages and components would not change.
 *
 * File formats (what an editor writes) are defined separately by the Zod
 * schemas in `src/lib/content/schemas.ts`.
 */

// ---------------------------------------------------------------------------
// Shared
// ---------------------------------------------------------------------------

/** An internal path ("/games") or an absolute https URL. Validated at load. */
export type Href = string;

export interface LinkItem {
  label: string;
  href: Href;
}

/** A static, publicly intended image under `public/`. */
export interface MediaAsset {
  /** Site-relative path, e.g. "/games/blockmates/screenshots/01.png". */
  src: string;
  width: number;
  height: number;
  /** Required, meaningful alternative text. */
  alt: string;
}

/** Validated, safe Markdown source (ordinary Markdown + GFM, no HTML/MDX). */
export interface MarkdownContent {
  source: string;
}

// ---------------------------------------------------------------------------
// Site settings, company information, navigation, features, SEO
// ---------------------------------------------------------------------------

export interface CompanyInformation {
  /** Approved brand name — source-controlled in code, not editable content. */
  name: string;
  /** Approved slogan — source-controlled in code. */
  slogan: string;
  copyrightHolder: string;
  socialLinks: LinkItem[];
  /** Legal entity lines — only after company registration (planned Jan 2027). */
  legalLines: string[];
  /** Short studio description shown in the footer brand area. */
  description?: string;
}

export interface SeoMetadata {
  title?: string;
  description?: string;
  socialImage?: MediaAsset | null;
}

export interface SiteSettings {
  /** Approved canonical origin — code-defined, never content-editable. */
  url: string;
  locale: string;
  company: CompanyInformation;
  /** Site-wide defaults. Production indexing is controlled by environment, not content. */
  seo: { defaultDescription: string; defaultSocialImage: MediaAsset | null };
}

export interface NavigationGroup {
  label: string;
  href: Href;
  children: LinkItem[];
}

export type NavigationItem = LinkItem | NavigationGroup;

export interface NavigationSettings {
  main: NavigationItem[];
  footer: LinkItem[];
}

/**
 * Feature flags. Each flag has a real consumer. Flags can never disable
 * legal, support or account-deletion resources.
 */
export interface FeatureSettings {
  homeFeaturedGames: boolean;
  homeUpcomingGames: boolean;
  gameScreenshots: boolean;
  gameFaq: boolean;
  footerSocialLinks: boolean;
}

export interface RedirectDefinition {
  source: string;
  destination: string;
  permanent: boolean;
}

// ---------------------------------------------------------------------------
// Company pages
// ---------------------------------------------------------------------------

export interface HomepageContent {
  hero: {
    eyebrow: string;
    intro: string;
    primaryAction: LinkItem;
    secondaryAction?: LinkItem;
  };
  about: {
    eyebrow: string;
    title: string;
    body: string[];
    /** Approved brand-name meaning. */
    nameMeaning: { term: string; meaning: string }[];
    link?: LinkItem;
  };
}

/** A collection section on the Games portfolio page. */
export interface PortfolioSectionText {
  title: string;
  description?: string;
}

/** Editable text of the Games portfolio and Upcoming Games pages (content/company/portfolio.json). */
export interface PortfolioContent {
  games: {
    eyebrow?: string;
    title: string;
    intro: string;
    available: PortfolioSectionText;
    upcoming: PortfolioSectionText;
    /** Released games without a store action, and discontinued games. */
    catalogue: PortfolioSectionText;
    /** Shown only when no game is listed at all. */
    empty: string;
  };
  upcoming: {
    eyebrow?: string;
    title: string;
    intro: string;
    empty: string;
    emptyLink: LinkItem;
  };
}

/**
 * Company page status:
 *  - placeholder:      reserved URL, content not written
 *  - pending-approval: complete proposed content awaiting owner approval (never indexed)
 *  - published:        owner-approved
 */
export type PageStatus = "placeholder" | "pending-approval" | "published";

export type CompanyPageId = "about" | "support";

export interface CompanyPage {
  id: CompanyPageId;
  title: string;
  description?: string;
  status: PageStatus;
  /** Shown on placeholder pages, e.g. "W05". */
  plannedMilestone?: string;
  /** Small label above the page title. */
  eyebrow?: string;
  /** Introductory paragraph shown in the page header. */
  lead?: string;
  body: MarkdownContent | null;
}

export type ContactPurpose = "general" | "support" | "privacy" | "business" | "press";

export interface ContactAddress {
  purpose: ContactPurpose;
  label: string;
  email: string;
}

export interface ContactInformation {
  title: string;
  status: PageStatus;
  plannedMilestone?: string;
  intro: string;
  eyebrow?: string;
  /** Pointer to game support (shown whatever the mailbox state). */
  supportPrompt?: { title: string; body: string; link: LinkItem };
  /** Only addresses marked verified in content are ever exposed. */
  addresses: ContactAddress[];
}

// ---------------------------------------------------------------------------
// Legal and support documents
// ---------------------------------------------------------------------------

export type ResourceDocumentType = "privacy-policy" | "terms-of-use" | "support" | "account-deletion";

/**
 * "placeholder": the permanent URL exists; no content yet.
 * "draft":       content is being written; never rendered or shipped.
 * "approved":    owner-approved; rendered with effective date and version.
 */
export type DocumentApprovalStatus = "placeholder" | "draft" | "approved";

export type DocumentScope = { kind: "site" } | { kind: "game"; gameId: string };

interface ResourceDocumentBase<T extends ResourceDocumentType> {
  type: T;
  appliesTo: DocumentScope;
  title: string;
  plannedMilestone?: string;
}

export type ResourceDocument<T extends ResourceDocumentType = ResourceDocumentType> =
  | (ResourceDocumentBase<T> & { status: "placeholder" | "draft" })
  | (ResourceDocumentBase<T> & {
      status: "approved";
      /** ISO dates (YYYY-MM-DD). */
      effectiveDate: string;
      lastUpdated: string;
      versionLabel: string;
      body: MarkdownContent;
    });

export type LegalDocument = ResourceDocument<"privacy-policy" | "terms-of-use">;
export type GameSupportContent = ResourceDocument<"support">;
export type AccountDeletionInformation = ResourceDocument<"account-deletion">;

// ---------------------------------------------------------------------------
// Games
// ---------------------------------------------------------------------------

/** Development stage — what players can expect. Independent of publication. */
export type GameLifecycle = "in-development" | "coming-soon" | "alpha" | "beta" | "released" | "discontinued";

/**
 * Promotional publication — whether the game page is public.
 * "draft":       never public; may be confidential.
 * "published":   public promotional page.
 * "unpublished": promotional page withdrawn; permanent legal/support URLs stay.
 * `archived` (separate flag) keeps a published page reachable but unlisted.
 */
export type PublicationStatus = "draft" | "published" | "unpublished";

export type PlatformId = "android" | "ios" | "windows" | "steam" | "web" | "other";
export type PlatformStatus = "hidden" | "coming-soon" | "testing" | "live" | "removed";

export interface GamePlatform {
  platform: PlatformId;
  status: PlatformStatus;
  /** Public store/listing URL. Only for "live"; never a private testing link. */
  storeUrl?: string;
  /**
   * Set by the owner after opening the URL and confirming it is the public
   * listing under the ZillNeuron account. Validation checks URL structure
   * only — it never contacts the store. Store actions require this.
   */
  storeUrlConfirmed: boolean;
  /** Use official store badge artwork (W06) instead of a text action; live only. */
  showBadge: boolean;
  /** Optional public note, e.g. "Planned for 2027". */
  releaseNote?: string;
}

export interface GameFeature {
  title: string;
  description: string;
}

export interface GameFaq {
  question: string;
  answer: string;
}

export interface GameScreenshot extends MediaAsset {
  order: number;
}

export interface GameTrailer {
  provider: "youtube";
  videoId: string;
  title: string;
}

export interface GameMedia {
  icon: MediaAsset | null;
  logo: MediaAsset | null;
  hero: MediaAsset | null;
  promo: MediaAsset | null;
  socialImage: MediaAsset | null;
  /** Sorted by `order`. */
  screenshots: GameScreenshot[];
  /** Labelled placeholder frames shown while no approved screenshots exist. */
  placeholderScreenshotCount: number;
  trailer: GameTrailer | null;
}

export type ThemePresetId = "corporate-dark" | "blockmates-paper-light";

/** Configurable game-page sections. Support & legal links are always rendered. */
export type GameSectionId = "description" | "gameplay" | "features" | "screenshots" | "faq";

export interface GameAppearance {
  themePreset: ThemePresetId;
  /** Visible sections in display order. */
  sections: GameSectionId[];
}

export interface Game {
  internalId: string;
  slug: string;
  title: string;
  shortName: string;
  subtitle?: string;
  category?: string;
  genres: string[];
  shortDescription: string;
  fullDescription: MarkdownContent | null;
  developer: string;
  publisher: string;
  lifecycle: GameLifecycle;
  publication: PublicationStatus;
  archived: boolean;
  featured: boolean;
  displayOrder: number;
  /** Public release date (YYYY-MM-DD), only once officially announced. */
  releaseDate?: string;
  gameplay: string;
  /** Gameplay section heading; the page falls back to "How it plays". */
  gameplayTitle?: string;
  features: GameFeature[];
  faq: GameFaq[];
  media: GameMedia;
  platforms: GamePlatform[];
  appearance: GameAppearance;
  accountDeletionApplicable: boolean;
  seo: SeoMetadata;
}

/** Minimal public projection used by the game route layout and resource pages. */
export interface GameShell {
  internalId: string;
  slug: string;
  title: string;
  shortName: string;
  themePreset: ThemePresetId;
}
