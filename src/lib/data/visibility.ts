/**
 * Visibility rules — the single place that decides what is public and where.
 * Pure functions, unit-tested, independent of the storage format.
 * docs/game-publishing.md explains these rules for content editors.
 *
 * Promotional visibility (game page, listings, metadata, sitemap):
 *  - Public page: publication === "published"  (lifecycle never makes a game public)
 *  - Listed:      public and not archived
 *  - Upcoming:    listed, lifecycle in development / coming soon / alpha / beta
 *  - Available:   listed, released, and at least one platform with an active store action
 *  - Featured:    listed, featured, and not discontinued
 *  - Catalogue:   listed but neither upcoming nor available (released without a live
 *                 platform, discontinued) — shown only in the portfolio's "More games"
 *
 * Product lifecycle, platform status, store links and badges are separate:
 *  - A platform shows a store action only when it is "live", has a store URL the
 *    owner confirmed (storeUrlConfirmed), and the game is not discontinued.
 *  - A released game is presented as "Available now" only while it has a store action.
 *
 * Permanent resources (privacy, terms, support, account deletion) are
 * independent of promotional publication:
 *  - an "approved" document is always available at its permanent URL;
 *  - otherwise the URL shows a placeholder for any non-draft game
 *    ("published" or "unpublished");
 *  - draft games expose nothing.
 *
 * Draft preview (`next dev` only, see env.ts) treats drafts as published.
 */
import type {
  DocumentApprovalStatus,
  Game,
  GameLifecycle,
  GamePlatform,
  PublicationStatus,
} from "@/types/content";

export interface VisibilityContext {
  /** Only ever true in `next dev` with ZN_PREVIEW_DRAFTS=true. */
  draftPreview?: boolean;
}

export const PRE_RELEASE_LIFECYCLES: readonly GameLifecycle[] = [
  "in-development",
  "coming-soon",
  "alpha",
  "beta",
];

type PublicationFields = Pick<Game, "publication">;

function effectivePublication(game: PublicationFields, ctx?: VisibilityContext): PublicationStatus {
  return ctx?.draftPreview && game.publication === "draft" ? "published" : game.publication;
}

export function isPublic(game: PublicationFields, ctx?: VisibilityContext): boolean {
  return effectivePublication(game, ctx) === "published";
}

export function isListed(game: Game, ctx?: VisibilityContext): boolean {
  return isPublic(game, ctx) && !game.archived;
}

export function isUpcoming(game: Game, ctx?: VisibilityContext): boolean {
  return isListed(game, ctx) && PRE_RELEASE_LIFECYCLES.includes(game.lifecycle);
}

/** Platforms with an active store action (link to a public, owner-confirmed listing). */
export function storeActions(game: Pick<Game, "lifecycle" | "platforms">): GamePlatform[] {
  if (game.lifecycle === "discontinued") return [];
  return game.platforms.filter((p) => p.status === "live" && Boolean(p.storeUrl) && p.storeUrlConfirmed);
}

export function isAvailable(game: Game, ctx?: VisibilityContext): boolean {
  return isListed(game, ctx) && game.lifecycle === "released" && storeActions(game).length > 0;
}

export function isFeatured(game: Game, ctx?: VisibilityContext): boolean {
  return isListed(game, ctx) && game.featured && game.lifecycle !== "discontinued";
}

/** Listed games that are neither upcoming nor available ("More games" on /games). */
export function isCatalogueOnly(game: Game, ctx?: VisibilityContext): boolean {
  return isListed(game, ctx) && !isUpcoming(game, ctx) && !isAvailable(game, ctx);
}

/**
 * Status shown on cards and the game hero. Distinguishes a released game that
 * can be acquired ("available") from one that cannot ("released").
 */
export type PublicGameStatus = Exclude<GameLifecycle, "released"> | "available" | "released";

export function publicStatus(game: Pick<Game, "lifecycle" | "platforms">): PublicGameStatus {
  if (game.lifecycle !== "released") return game.lifecycle;
  return storeActions(game).length > 0 ? "available" : "released";
}

/**
 * Whether a game's permanent resource URL may be served.
 * Never depends on archived/featured/lifecycle/platforms or on the promotional page.
 */
export function isResourceAvailable(
  game: PublicationFields,
  documentStatus: DocumentApprovalStatus,
  ctx?: VisibilityContext,
): boolean {
  return documentStatus === "approved" || effectivePublication(game, ctx) !== "draft";
}

/**
 * Deterministic order: displayOrder, then title (code-point order, case-insensitive,
 * independent of the machine's locale), then the permanent internalId.
 */
export function byDisplayOrder(a: Game, b: Game): number {
  if (a.displayOrder !== b.displayOrder) return a.displayOrder - b.displayOrder;
  const ta = a.title.toLowerCase();
  const tb = b.title.toLowerCase();
  if (ta !== tb) return ta < tb ? -1 : 1;
  return a.internalId < b.internalId ? -1 : a.internalId > b.internalId ? 1 : 0;
}

/**
 * Upcoming games for the homepage, excluding games already shown in the
 * Featured section so the same game is not repeated on one page.
 */
export function upcomingExcluding(
  games: readonly Game[],
  shown: readonly Game[],
  ctx?: VisibilityContext,
): Game[] {
  const shownIds = new Set(shown.map((g) => g.internalId));
  return games.filter((g) => isUpcoming(g, ctx) && !shownIds.has(g.internalId)).sort(byDisplayOrder);
}
