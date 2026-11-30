/**
 * Release readiness — a STRICTER check than the build validation.
 *
 *   pnpm content:validate          valid to build (what `pnpm build` and CI enforce)
 *   pnpm content:validate:release  ready to launch publicly (W10 gate)
 *
 * A URL that returns a placeholder page keeps working (URL continuity) but is
 * not a complete legal resource (resource readiness). This check reports every
 * known launch blocker as "release-blocker". The current prototype is EXPECTED
 * to fail it until W05–W07 content and W06 artwork exist; that is not a defect.
 *
 * Heuristics are labelled as such: the check can confirm that an approved
 * support or account-deletion page contains a way to act (a link or email),
 * not that the instructions are legally sufficient — that is the owner's review.
 */
import { brandAssets, type BrandAssetKey } from "@/lib/config/brand-assets";
import {
  gamePageReadiness,
  gamePath,
  gameSubRoutes,
  staticRoutes,
  subRouteDocumentType,
} from "@/lib/config/routes";
import type { ContentIssue } from "@/lib/content/issues";
import { followRedirects, type LoadResult } from "@/lib/content/load";
import { parseMarkdown } from "@/lib/content/markdown";
import type { ResourceDocument } from "@/types/content";

export interface ReleaseOptions {
  /** Name of an active automated-test fixture site, if any. */
  fixture: string | null;
}

const USED_BRAND_ASSETS: readonly BrandAssetKey[] = ["horizontal", "compactHorizontal"];

export function checkReleaseReadiness(result: LoadResult, options: ReleaseOptions): ContentIssue[] {
  const repository = result.repository;
  const blockers: ContentIssue[] = [];
  const block = (
    file: string,
    entity: string | undefined,
    field: string | undefined,
    message: string,
    fix: string,
    code: string,
  ) => blockers.push({ severity: "release-blocker", file, entity, field, message, fix, code });

  if (options.fixture) {
    block(
      "ZN_FIXTURE_SITE",
      undefined,
      undefined,
      `The automated-test fixture site "${options.fixture}" is active.`,
      "Unset ZN_FIXTURE_SITE. Fixture builds must never be deployed.",
      "fixture-site",
    );
  }
  if (!repository) return blockers;

  // Warnings that become blockers at release.
  for (const issue of result.issues) {
    if (issue.code === "public-unreferenced") {
      blockers.push({
        ...issue,
        severity: "release-blocker",
        message: `${issue.message} Unreferenced public files are downloadable but unreviewed.`,
      });
    }
  }

  // Page templates and company pages.
  for (const route of staticRoutes.filter((r) => r.readiness === "prototype")) {
    block(
      "src/lib/config/routes.ts",
      `route:${route.path}`,
      "readiness",
      `The ${route.path} page is still a visual prototype.`,
      'Approve the final page design (W05/W06) and set its readiness to "ready".',
      "prototype-route",
    );
  }
  if (gamePageReadiness !== "ready") {
    block(
      "src/lib/config/routes.ts",
      "route:/games/[slug]",
      "gamePageReadiness",
      "The game page template is still a prototype.",
      "Approve the final game page design (W06).",
      "prototype-route",
    );
  }
  for (const id of ["about", "support"] as const) {
    if (repository.pages[id].status !== "published") {
      block(
        `content/company/${id}.md`,
        `page:${id}`,
        "status",
        `The ${repository.pages[id].title} page is a placeholder.`,
        "Write and approve the page (W05), then set status: published.",
        "placeholder-page",
      );
    }
  }
  if (repository.contact.status !== "published" || repository.contact.addresses.length === 0) {
    block(
      "content/company/contact.json",
      "page:contact",
      "addresses",
      "The Contact page is a placeholder or lists no verified address.",
      "Set up the business mailbox (W09), add the verified addresses and set status: published.",
      "placeholder-page",
    );
  }

  // Brand assets.
  const missingBrand = USED_BRAND_ASSETS.filter((key) => !brandAssets[key]);
  if (missingBrand.length > 0) {
    block(
      "src/lib/config/brand-assets.ts",
      "brand",
      missingBrand.join(", "),
      "Approved ZillNeuron logo exports are missing; placeholders are shown.",
      "Add the owner-supplied exports to public/brand/ and register them (docs/asset-inventory.md).",
      "missing-brand-asset",
    );
  }

  // Website legal documents.
  for (const [file, document] of [
    ["content/company/privacy.md", repository.siteDocuments["privacy-policy"]],
    ["content/company/terms.md", repository.siteDocuments["terms-of-use"]],
  ] as const) {
    checkDocument(file, "site", document, block);
  }

  const registered = new Set(repository.permanentRoutes.map((r) => r.path));
  for (const { game, documents } of repository.games) {
    if (game.publication === "draft") continue;
    const dir = `content/games/${game.slug}`;
    const entity = `game:${game.slug}`;
    for (const sub of gameSubRoutes) {
      const document = documents[subRouteDocumentType[sub]];
      if (!document) continue;
      checkDocument(`${dir}/${sub}.md`, entity, document, block);
      const url = gamePath(game.slug, sub);
      if (!registered.has(url)) {
        block(
          "content/settings/permanent-routes.json",
          entity,
          "routes",
          `${url} is not registered as a permanent URL.`,
          "Add it to permanent-routes.json so it can never break unnoticed.",
          "unregistered-permanent-url",
        );
      }
    }
    if (game.publication !== "published") continue;
    const json = `${dir}/game.json`;
    if (!game.media.icon)
      block(
        json,
        entity,
        "media.icon",
        `${game.shortName} has no approved icon; a placeholder is shown.`,
        "Add the approved icon (W06).",
        "missing-game-media",
      );
    if (!game.media.hero)
      block(
        json,
        entity,
        "media.hero",
        `${game.shortName} has no approved key art; a placeholder is shown.`,
        "Add the approved key art (W06).",
        "missing-game-media",
      );
    if (
      game.appearance.sections.includes("screenshots") &&
      game.media.screenshots.length === 0 &&
      game.media.placeholderScreenshotCount > 0
    ) {
      block(
        json,
        entity,
        "media.screenshots",
        `${game.shortName} shows ${game.media.placeholderScreenshotCount} placeholder screenshot frames.`,
        "Add approved screenshots and set placeholderScreenshotCount to 0 (W06).",
        "missing-game-media",
      );
    }
  }

  // Permanent URLs: every registered legal/support URL must end at an approved document.
  for (const route of repository.permanentRoutes) {
    const target = followRedirects(route.path, repository.redirects) ?? route.path;
    const document = documentAt(target, repository);
    if (document && document.status !== "approved") {
      block(
        "content/settings/permanent-routes.json",
        `url:${route.path}`,
        undefined,
        `${route.path} resolves but shows a placeholder, not an approved document.`,
        "Approve the document it points to (W07).",
        "permanent-url-placeholder",
      );
    }
  }
  return blockers;
}

function documentAt(
  target: string,
  repository: NonNullable<LoadResult["repository"]>,
): ResourceDocument | null {
  if (target === "/privacy") return repository.siteDocuments["privacy-policy"];
  if (target === "/terms") return repository.siteDocuments["terms-of-use"];
  const match = /^\/games\/([a-z0-9-]+)\/(privacy|terms|support|delete-account)$/.exec(target);
  if (!match) return null;
  const entry = repository.games.find((e) => e.game.slug === match[1]);
  return entry?.documents[subRouteDocumentType[match[2] as keyof typeof subRouteDocumentType]] ?? null;
}

function checkDocument(
  file: string,
  entity: string,
  document: ResourceDocument,
  block: (
    file: string,
    entity: string | undefined,
    field: string | undefined,
    message: string,
    fix: string,
    code: string,
  ) => void,
): void {
  if (document.status !== "approved") {
    block(
      file,
      entity,
      "status",
      `${document.title} is ${document.status === "draft" ? "a draft" : "a placeholder"}, not an approved document.`,
      "Add the owner-approved text and set status: approved with dates and version (W07).",
      "document-not-approved",
    );
    return;
  }
  if (document.type === "support" || document.type === "account-deletion") {
    const hasAction = containsAction(document.body.source);
    if (!hasAction) {
      block(
        file,
        entity,
        "body",
        `${document.title} contains no link or email address, so it does not tell players how to ${document.type === "support" ? "get help" : "request deletion"} (heuristic check).`,
        "Add the support / deletion request channel (email or form link).",
        "document-without-action",
      );
    }
  }
}

function containsAction(markdown: string): boolean {
  let found = false;
  const visit = (node: { type: string; url?: string; children?: unknown[] }) => {
    if ((node.type === "link" || node.type === "definition") && node.url) found = true;
    for (const child of node.children ?? []) visit(child as typeof node);
  };
  visit(parseMarkdown(markdown) as unknown as { type: string; children?: unknown[] });
  return found;
}
