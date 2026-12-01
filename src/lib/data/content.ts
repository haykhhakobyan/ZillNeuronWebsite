/**
 * Runtime entry point to content (server-only).
 *
 * Loads and validates `content/` once per server process (every request in
 * `next dev`, so edits show on refresh) and throws ContentValidationError on
 * blocking issues — which makes `next build` fail on invalid content even if
 * the separate `pnpm content:validate` step was skipped.
 *
 * Exposes only the public-safe access object. Nothing outside src/lib/data
 * and src/lib/content reads content files.
 */
import "server-only";
import { isDraftPreviewEnabled } from "@/lib/config/env";
import { ContentValidationError, isFailing } from "@/lib/content/issues";
import { loadContent, type ContentRepository } from "@/lib/content/load";
import { createPublicContentAccess, type PublicContentAccess } from "@/lib/content/public-access";
import { resolveContentRoots } from "@/lib/content/roots";

let cached: ContentRepository | null = null;

function loadRepository(): ContentRepository {
  const root = process.cwd();
  const { contentDir, publicDir, realSitePublicGames } = resolveContentRoots(root);
  const result = loadContent({
    contentDir,
    publicDir,
    projectRoot: root,
    ignorePublicGameFolders: realSitePublicGames,
  });
  if (!result.repository || result.issues.some(isFailing)) {
    throw new ContentValidationError(result.issues);
  }
  return result.repository;
}

function repository(): ContentRepository {
  if (process.env.NODE_ENV === "development") return loadRepository();
  cached ??= loadRepository();
  return cached;
}

export function getContent(): PublicContentAccess {
  return createPublicContentAccess(repository(), { draftPreview: isDraftPreviewEnabled() });
}

export function isDraftPreviewActive(): boolean {
  return isDraftPreviewEnabled();
}
