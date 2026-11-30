/**
 * Game slugs that can never be used because they collide with current or
 * future routes. Source-controlled on purpose (W01 §G.5): not CMS-editable.
 */
export const RESERVED_GAME_SLUGS: ReadonlySet<string> = new Set([
  "upcoming",
  "available",
  "released",
  "featured",
  "all",
  "archive",
  "archived",
  "new",
  "search",
  "page",
  "category",
  "categories",
  "tag",
  "tags",
  "privacy",
  "terms",
  "support",
  "contact",
  "about",
  "delete-account",
  "admin",
  "api",
  "preview",
  "draft",
  "feed",
  "rss",
  "sitemap",
  "robots",
  "assets",
  "media",
  "static",
  "_next",
  "games",
  "game",
  "news",
  "blog",
  "press",
  "legal",
  "account",
  "login",
  "logout",
  "dev",
]);

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** True when `slug` is syntactically valid and not reserved. */
export function isValidGameSlug(slug: string): boolean {
  return slug.length >= 2 && slug.length <= 60 && SLUG_PATTERN.test(slug) && !RESERVED_GAME_SLUGS.has(slug);
}
