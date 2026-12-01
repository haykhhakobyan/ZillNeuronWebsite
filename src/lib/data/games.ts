/**
 * Game data access boundary (public-safe).
 *
 * W02: read a temporary TypeScript source. W03: reads validated files from
 * content/games/<slug>/ through the file-based provider. Signatures are
 * unchanged and stay async so a future CMS adapter can replace the body
 * without touching pages (docs/future-cms-migration.md).
 */
import { cache } from "react";
import type { GameSubRoute } from "@/lib/config/routes";
import { getContent } from "@/lib/data/content";
import type { Game, GameShell, ResourceDocument, ResourceDocumentType } from "@/types/content";

/** Published, non-archived games, in display order. */
export const getListedGames = cache(async (): Promise<Game[]> => getContent().listedGames());

export const getFeaturedGames = cache(async (): Promise<Game[]> => getContent().featuredGames());

export const getUpcomingGames = cache(async (): Promise<Game[]> => getContent().upcomingGames());

export const getAvailableGames = cache(async (): Promise<Game[]> => getContent().availableGames());

/** Listed games that are neither upcoming nor available ("More games" on /games). */
export const getCatalogueGames = cache(async (): Promise<Game[]> => getContent().catalogueGames());

/**
 * Resolve a public promotional game page by slug. Returns null for unknown,
 * reserved, malformed, draft or unpublished slugs (callers use notFound()).
 * Archived games still resolve.
 */
export const getGameBySlug = cache(async (slug: string): Promise<Game | null> =>
  getContent().gameBySlug(slug),
);

/** Game identity for any game with at least one public URL (page or resource). */
export const getGameShell = cache(async (slug: string): Promise<GameShell | null> =>
  getContent().gameShell(slug),
);

/** A game's permanent legal/support resource, independent of promotional publication. */
export const getGameDocument = cache(
  async (slug: string, type: ResourceDocumentType): Promise<ResourceDocument | null> =>
    getContent().gameDocument(slug, type),
);

export const getGameResourceLinks = cache(async (slug: string) => getContent().gameResourceRoutes(slug));

/** Slugs of public promotional pages, pre-rendered at build time. */
export async function getPublicGameSlugs(): Promise<string[]> {
  return getContent().promotionalGameSlugs();
}

/** Slugs whose given resource route exists, pre-rendered at build time. */
export async function getResourceGameSlugs(sub: GameSubRoute): Promise<string[]> {
  return getContent().resourceGameSlugs(sub);
}

/** Games listed in the company support hub (any non-draft game with a public resource). */
export const getSupportDirectory = cache(async () => getContent().supportDirectory());
