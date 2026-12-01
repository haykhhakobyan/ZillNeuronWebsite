/**
 * Where content is read from. Self-contained (relative imports only) because
 * next.config.ts imports it.
 *
 * Normally: content/ and public/ in the project root.
 *
 * Automated tests only: ZN_FIXTURE_SITE=<name> builds the site from
 * tests/fixtures/sites/<name>/content into a separate output folder
 * (.next-fixture), so browser tests can exercise publishing states with
 * fictional TEST games without touching real content. The name must match an
 * existing fixture folder. A fixture site shows a banner, fails the release
 * check and must never be deployed.
 */
import fs from "node:fs";
import path from "node:path";

export interface ContentRoots {
  contentDir: string;
  publicDir: string;
  /**
   * Fixture builds only: game media folders in the shared public/ that belong to the
   * real site (content/games/<slug>). A fixture site is built from the same public/
   * folder, so its validation ignores them instead of reporting "media for an unknown
   * game". Always empty for the real site.
   */
  realSitePublicGames: string[];
  /** Fixture name when ZN_FIXTURE_SITE is set, otherwise null. */
  fixture: string | null;
}

export const FIXTURE_DIST_DIR = ".next-fixture";

export function fixtureSiteName(): string | null {
  const name = process.env.ZN_FIXTURE_SITE?.trim();
  return name ? name : null;
}

export function resolveContentRoots(projectRoot: string = process.cwd()): ContentRoots {
  const publicDir = path.join(projectRoot, "public");
  const fixture = fixtureSiteName();
  if (!fixture) {
    return {
      contentDir: path.join(projectRoot, "content"),
      publicDir,
      realSitePublicGames: [],
      fixture: null,
    };
  }
  if (!/^[a-z0-9-]+$/.test(fixture)) {
    throw new Error(`ZN_FIXTURE_SITE="${fixture}" is not a valid fixture name.`);
  }
  const contentDir = path.join(projectRoot, "tests", "fixtures", "sites", fixture, "content");
  if (!fs.existsSync(contentDir)) {
    throw new Error(`ZN_FIXTURE_SITE="${fixture}": ${contentDir} does not exist.`);
  }
  const realGames = path.join(projectRoot, "content", "games");
  const realSitePublicGames = fs.existsSync(realGames)
    ? fs
        .readdirSync(realGames, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
    : [];
  return { contentDir, publicDir, realSitePublicGames, fixture };
}

/** Build output folder: .next normally, .next-fixture for fixture builds. */
export function buildDirName(): string {
  return fixtureSiteName() ? FIXTURE_DIST_DIR : ".next";
}
