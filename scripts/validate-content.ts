/**
 * pnpm content:validate            valid to build (runs before every build and in CI)
 * pnpm content:validate:release    stricter: ready to launch publicly (expected to fail
 *                                  until W05–W07 content and W06 artwork exist)
 *
 * Validates content/ (or the active test fixture), the confidentiality of
 * public/, the generated JSON Schemas and the local-only folder rules, and
 * prints a report. Exit code 1 on errors, publication-blocking issues and —
 * in release mode — release blockers. Warnings and draft notices never fail.
 */
import path from "node:path";
import { formatIssues, isFailing, summarizeIssues } from "@/lib/content/issues";
import { loadContent } from "@/lib/content/load";
import { checkReleaseReadiness } from "@/lib/content/release";
import { checkRepository } from "@/lib/content/repository-checks";
import { resolveContentRoots } from "@/lib/content/roots";

const release = process.argv.includes("--release");
const root = path.resolve(import.meta.dirname, "..");
const started = performance.now();
const roots = resolveContentRoots(root);
const result = loadContent({
  contentDir: roots.contentDir,
  publicDir: roots.publicDir,
  projectRoot: root,
  ignorePublicGameFolders: roots.realSitePublicGames,
});
const issues = [
  ...result.issues,
  ...checkRepository(root),
  ...(release ? checkReleaseReadiness(result, { fixture: roots.fixture }) : []),
];
const elapsed = Math.round(performance.now() - started);
const counts = summarizeIssues(issues);
const failed = issues.some(isFailing) || result.repository === null;

console.log(
  `Content validation${release ? " (RELEASE READINESS)" : ""} - ${result.filesChecked.length} files checked in ${elapsed} ms`,
);
if (roots.fixture)
  console.log(
    `NOTE: automated-test fixture site "${roots.fixture}" (${path.relative(root, roots.contentDir)})`,
  );
if (result.repository) {
  const games = result.repository.games.map(
    (e) => `${e.game.slug} (${e.game.publication}, ${e.game.lifecycle})`,
  );
  console.log(`Games discovered: ${games.length > 0 ? games.join(", ") : "none"}`);
}
if (issues.length > 0) console.log(`\n${formatIssues(issues)}\n`);
console.log(
  `Summary: ${counts.error} error(s), ${counts["publication-error"]} publication-blocking, ` +
    (release ? `${counts["release-blocker"]} release blocker(s), ` : "") +
    `${counts.warning} warning(s), ${counts["draft-incomplete"]} draft notice(s) -> ${failed ? "FAILED" : "PASSED"}`,
);
if (release && failed && counts.error + counts["publication-error"] === 0) {
  console.log("The content is valid to build; the release blockers above must be resolved before launch.");
}
process.exitCode = failed ? 1 : 0;
