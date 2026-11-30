/**
 * Public-safe content access.
 *
 * Wraps a validated ContentRepository and exposes ONLY what may be shown
 * publicly, already filtered by the central visibility rules. Pages and
 * components use these methods (through src/lib/data/*) and never see the
 * unfiltered repository, drafts, unverified contact addresses or hidden
 * platforms.
 *
 * Storage-independent: a future CMS adapter would produce a repository-like
 * object (or implement this interface directly) and pages would not change.
 */
import { isValidGameSlug } from "@/lib/config/reserved-slugs";
import {
  gamePageReadiness,
  gamePath,
  gameSubRoutes,
  staticRoutes,
  subRouteDocumentType,
  type GameSubRoute,
} from "@/lib/config/routes";
import type { ContentRepository, GameEntry } from "@/lib/content/load";
import {
  byDisplayOrder,
  isAvailable,
  isCatalogueOnly,
  isFeatured,
  isListed,
  isPublic,
  isResourceAvailable,
  isUpcoming,
  type VisibilityContext,
} from "@/lib/data/visibility";
import type {
  CompanyPage,
  CompanyPageId,
  ContactInformation,
  FeatureSettings,
  Game,
  GameShell,
  HomepageContent,
  LegalDocument,
  NavigationSettings,
  ResourceDocument,
  ResourceDocumentType,
  SiteSettings,
} from "@/types/content";

export interface SitemapEntry {
  path: string;
  lastModified?: string;
}

export interface PublicContentAccess {
  site(): SiteSettings;
  navigation(): NavigationSettings;
  features(): FeatureSettings;
  home(): HomepageContent;
  companyPage(id: CompanyPageId): CompanyPage;
  contact(): ContactInformation;
  siteDocument(type: "privacy-policy" | "terms-of-use"): LegalDocument;

  listedGames(): Game[];
  featuredGames(): Game[];
  upcomingGames(): Game[];
  availableGames(): Game[];
  /** Listed games that are neither upcoming nor available (released without a store action, discontinued). */
  catalogueGames(): Game[];
  /** Public promotional page, or null (unknown, reserved, malformed, draft, unpublished). */
  gameBySlug(slug: string): Game | null;
  /** Minimal shell for any game with at least one public URL. */
  gameShell(slug: string): GameShell | null;
  /** A game's permanent resource, independent of promotional publication. */
  gameDocument(slug: string, type: ResourceDocumentType): ResourceDocument | null;
  /** Resource links shown on a game page (only resources that are available). */
  gameResourceRoutes(slug: string): { sub: GameSubRoute; href: string }[];

  promotionalGameSlugs(): string[];
  resourceGameSlugs(sub: GameSubRoute): string[];
  /** Indexable routes (the sitemap route also checks the environment flag). */
  sitemapEntries(): SitemapEntry[];
}

export function createPublicContentAccess(
  repository: ContentRepository,
  ctx: VisibilityContext = {},
): PublicContentAccess {
  const bySlug = new Map(repository.games.map((entry) => [entry.game.slug, entry]));

  const findEntry = (slug: string): GameEntry | null =>
    isValidGameSlug(slug) ? (bySlug.get(slug) ?? null) : null;

  const publicGames = () => repository.games.map((e) => e.game).filter((g) => isPublic(g, ctx));

  const project = (game: Game): Game => ({
    ...game,
    // Hidden platforms may be unannounced: never hand them to rendering.
    platforms: game.platforms.filter((p) => p.status !== "hidden"),
  });

  const documentFor = (entry: GameEntry, type: ResourceDocumentType): ResourceDocument | null => {
    const document = entry.documents[type];
    return document && isResourceAvailable(entry.game, document.status, ctx) ? document : null;
  };

  const list = (predicate: (g: Game, c: VisibilityContext) => boolean) =>
    repository.games
      .map((e) => e.game)
      .filter((g) => predicate(g, ctx))
      .sort(byDisplayOrder)
      .map(project);

  return {
    site: () => repository.site,
    navigation: () => repository.navigation,
    features: () => repository.features,
    home: () => repository.home,
    companyPage: (id) => repository.pages[id],
    contact: () => repository.contact,
    siteDocument: (type) => repository.siteDocuments[type],

    listedGames: () => list(isListed),
    featuredGames: () => list(isFeatured),
    upcomingGames: () => list(isUpcoming),
    availableGames: () => list(isAvailable),
    catalogueGames: () => list(isCatalogueOnly),

    gameBySlug(slug) {
      const entry = findEntry(slug);
      return entry && isPublic(entry.game, ctx) ? project(entry.game) : null;
    },

    gameShell(slug) {
      const entry = findEntry(slug);
      if (!entry) return null;
      const hasPublicUrl =
        isPublic(entry.game, ctx) ||
        Object.values(entry.documents).some((d) => d && isResourceAvailable(entry.game, d.status, ctx));
      if (!hasPublicUrl) return null;
      const { internalId, title, shortName, appearance } = entry.game;
      return { internalId, slug: entry.game.slug, title, shortName, themePreset: appearance.themePreset };
    },

    gameDocument(slug, type) {
      const entry = findEntry(slug);
      return entry ? documentFor(entry, type) : null;
    },

    gameResourceRoutes(slug) {
      const entry = findEntry(slug);
      if (!entry) return [];
      return (["support", "privacy", "terms", "delete-account"] as const)
        .filter((sub) => documentFor(entry, subRouteDocumentType[sub]) !== null)
        .map((sub) => ({ sub, href: gamePath(entry.game.slug, sub) }));
    },

    promotionalGameSlugs: () => publicGames().map((g) => g.slug),

    resourceGameSlugs(sub) {
      const type = subRouteDocumentType[sub];
      return repository.games
        .filter((entry) => documentFor(entry, type) !== null)
        .map((entry) => entry.game.slug);
    },

    sitemapEntries() {
      const entries: SitemapEntry[] = [];
      for (const route of staticRoutes) {
        if (route.readiness === "ready") entries.push({ path: route.path });
      }
      for (const id of ["about", "support"] as const) {
        if (repository.pages[id].status === "published") entries.push({ path: `/${id}` });
      }
      if (repository.contact.status === "published") entries.push({ path: "/contact" });
      for (const [path, document] of [
        ["/privacy", repository.siteDocuments["privacy-policy"]],
        ["/terms", repository.siteDocuments["terms-of-use"]],
      ] as const) {
        if (document.status === "approved") entries.push({ path, lastModified: document.lastUpdated });
      }
      for (const entry of repository.games) {
        if (gamePageReadiness === "ready" && isListed(entry.game))
          entries.push({ path: gamePath(entry.game.slug) });
        for (const sub of gameSubRoutes) {
          const document = entry.documents[subRouteDocumentType[sub]];
          if (document?.status === "approved" && isResourceAvailable(entry.game, document.status)) {
            entries.push({ path: gamePath(entry.game.slug, sub), lastModified: document.lastUpdated });
          }
        }
      }
      return entries;
    },
  };
}

/** Whether a document page may be indexed: approved documents only. */
export function isDocumentIndexable(document: ResourceDocument): boolean {
  return document.status === "approved";
}
