/**
 * Public route registry.
 *
 * Readiness decides whether a route may be indexed and listed in the sitemap
 * (and only while indexing is enabled by environment):
 *  - "ready":       approved page template
 *  - "prototype":   visual prototype awaiting approval — never indexed
 *  - "content":     readiness comes from content status (a company page is
 *                   "published", a legal document is "approved")
 *
 * Game routes are discovered from content; their template readiness is below.
 */
import type { ResourceDocumentType } from "@/types/content";

export type RouteReadiness = "ready" | "prototype" | "content";

export interface StaticRoute {
  path: string;
  readiness: RouteReadiness;
}

export const staticRoutes: readonly StaticRoute[] = [
  { path: "/", readiness: "prototype" },
  { path: "/about", readiness: "content" },
  { path: "/games", readiness: "prototype" },
  { path: "/games/upcoming", readiness: "prototype" },
  { path: "/support", readiness: "content" },
  { path: "/contact", readiness: "content" },
  { path: "/privacy", readiness: "content" },
  { path: "/terms", readiness: "content" },
];

/** Game landing-page template readiness (approved in W06). */
export const gamePageReadiness: RouteReadiness = "prototype";

/** Permanent per-game resources (independent of promotional publication). */
export const gameSubRoutes = ["privacy", "terms", "support", "delete-account"] as const;
export type GameSubRoute = (typeof gameSubRoutes)[number];

export const subRouteDocumentType: Record<GameSubRoute, ResourceDocumentType> = {
  privacy: "privacy-policy",
  terms: "terms-of-use",
  support: "support",
  "delete-account": "account-deletion",
};

export const documentTypeSubRoute: Record<ResourceDocumentType, GameSubRoute> = {
  "privacy-policy": "privacy",
  "terms-of-use": "terms",
  support: "support",
  "account-deletion": "delete-account",
};

export function gamePath(slug: string, sub?: GameSubRoute): string {
  return sub ? `/games/${slug}/${sub}` : `/games/${slug}`;
}

/** Paths that content redirects may never claim. */
export const reservedPathPrefixes: readonly string[] = ["/_next", "/api", "/dev", "/admin"];
