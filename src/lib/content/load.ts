/**
 * File-based content loader and validator.
 *
 * Reads `content/` (JSON + Markdown), discovers games from
 * `content/games/<slug>/`, validates everything, cross-checks links, routes,
 * redirects, permanent URLs and the confidentiality of `public/`, and maps the
 * files onto the domain types in `src/types/content.ts`.
 *
 * Synchronous and dependency-free of Next.js so the same code runs in
 * `pnpm content:validate`, in unit tests (with fixture directories) and at
 * build time inside Next.js. File paths are only ever built from directory
 * listings and fixed file names — never from URL parameters.
 */
import fs from "node:fs";
import path from "node:path";
import { readImageSize } from "@/lib/content/image-size";
import type { z } from "zod";
import {
  gamePath,
  reservedPathPrefixes,
  staticRoutes,
  subRouteDocumentType,
  gameSubRoutes,
} from "@/lib/config/routes";
import { isValidGameSlug } from "@/lib/config/reserved-slugs";
import { FIX_SEPARATOR, formatFieldPath, IssueCollector, type ContentIssue } from "@/lib/content/issues";
import { splitFrontmatter, validateMarkdownBody, type LinkReference } from "@/lib/content/markdown";
import { redirectsFileSchema } from "@/lib/content/redirect-file";
import {
  companyPageFrontmatter,
  contactFile,
  DOCUMENT_FILES,
  documentFrontmatter,
  featuresFile,
  gameFile,
  homeFile,
  navigationFile,
  permanentRoutesFile,
  portfolioFile,
  SLUG_PATTERN,
  siteSettingsFile,
  type GameFile,
} from "@/lib/content/schemas";
import { checkHref, internalPathOf } from "@/lib/content/url-rules";
import { siteConfig } from "@/lib/config/site";
import { isResourceAvailable } from "@/lib/data/visibility";
import type {
  CompanyPage,
  CompanyPageId,
  ContactInformation,
  FeatureSettings,
  Game,
  HomepageContent,
  LegalDocument,
  MediaAsset,
  NavigationSettings,
  PortfolioContent,
  RedirectDefinition,
  ResourceDocument,
  ResourceDocumentType,
  SiteSettings,
} from "@/types/content";

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export interface GameEntry {
  game: Game;
  documents: Partial<Record<ResourceDocumentType, ResourceDocument>>;
}

export interface PermanentRoute {
  path: string;
  reason: string;
  /** internalId of the game a per-game legal/support URL belongs to (W04-R01). */
  gameId?: string;
}

/**
 * Everything in `content/`, validated — INCLUDING drafts. Internal to the
 * content layer: pages only ever receive filtered projections from
 * `createPublicContentAccess` (src/lib/content/public-access.ts).
 */
export interface ContentRepository {
  site: SiteSettings;
  navigation: NavigationSettings;
  features: FeatureSettings;
  redirects: RedirectDefinition[];
  permanentRoutes: PermanentRoute[];
  home: HomepageContent;
  portfolio: PortfolioContent;
  pages: Record<CompanyPageId, CompanyPage>;
  contact: ContactInformation;
  siteDocuments: { "privacy-policy": LegalDocument; "terms-of-use": LegalDocument };
  games: GameEntry[];
}

export interface LoadOptions {
  /** Absolute path of the `content/` directory. */
  contentDir: string;
  /** Absolute path of the `public/` directory (media existence + confidentiality). */
  publicDir: string;
  /** Used to print project-relative file names. Defaults to the parent of contentDir. */
  projectRoot?: string;
  /** Fixture builds only: real-site game folders in the shared public/ to skip (see roots.ts). */
  ignorePublicGameFolders?: readonly string[];
}

export interface LoadResult {
  /** Null when required files are missing or structurally invalid. */
  repository: ContentRepository | null;
  issues: ContentIssue[];
  /** Project-relative paths of every content file that was read. */
  filesChecked: string[];
}

const GAME_FILES = new Set(["game.json", "description.md", ...Object.keys(DOCUMENT_FILES)]);
const IGNORED_NAMES = new Set([".DS_Store", "Thumbs.db", "desktop.ini", ".gitkeep"]);
const REQUIRED_GAME_DOCUMENTS: readonly ResourceDocumentType[] = [
  "privacy-policy",
  "terms-of-use",
  "support",
];

// ---------------------------------------------------------------------------
// Loader
// ---------------------------------------------------------------------------

export function loadContent(options: LoadOptions): LoadResult {
  const loader = new Loader(options);
  return loader.run();
}

class Loader {
  private readonly c = new IssueCollector();
  private readonly filesChecked: string[] = [];
  /** Game folders that failed to load; route checks skip them to avoid cascading errors. */
  private readonly failedGameSlugs = new Set<string>();
  private readonly contentDir: string;
  private readonly publicDir: string;
  private readonly root: string;
  private readonly ignoredPublicGames: ReadonlySet<string>;

  constructor(options: LoadOptions) {
    this.contentDir = path.resolve(options.contentDir);
    this.publicDir = path.resolve(options.publicDir);
    this.root = path.resolve(options.projectRoot ?? path.dirname(this.contentDir));
    this.ignoredPublicGames = new Set(options.ignorePublicGameFolders ?? []);
  }

  run(): LoadResult {
    if (!isDirectory(this.contentDir)) {
      this.c.error(
        this.rel(this.contentDir),
        undefined,
        undefined,
        "The content directory does not exist.",
        "Restore content/ from Git.",
      );
      return this.result(null);
    }

    const site = this.readSiteSettings();
    const navigationRaw = this.readJson("settings/navigation.json", "settings:navigation", navigationFile);
    const features = this.readJson("settings/features.json", "settings:features", featuresFile);
    const redirectsRaw = this.readJson("settings/redirects.json", "settings:redirects", redirectsFileSchema);
    const permanentRaw = this.readJson(
      "settings/permanent-routes.json",
      "settings:permanent-routes",
      permanentRoutesFile,
    );
    const home = this.readJson("company/home.json", "page:home", homeFile);
    const portfolio = this.readJson("company/portfolio.json", "page:portfolio", portfolioFile);
    const contact = this.readContact();
    const about = this.readCompanyPage("about");
    const support = this.readCompanyPage("support");
    const sitePrivacy = this.readDocument("company/privacy.md", "privacy-policy", { kind: "site" }, true);
    const siteTerms = this.readDocument("company/terms.md", "terms-of-use", { kind: "site" }, true);
    const games = this.readGames();
    this.checkDisplayOrder(games.map((g) => g.entry.game));

    this.checkPublicMedia(games);

    if (
      !site ||
      !navigationRaw ||
      !features ||
      !redirectsRaw ||
      !permanentRaw ||
      !home ||
      !portfolio ||
      !contact ||
      !about ||
      !support ||
      !sitePrivacy ||
      !siteTerms
    ) {
      return this.result(null);
    }

    const repository: ContentRepository = {
      site,
      navigation: navigationRaw,
      features,
      redirects: redirectsRaw.redirects,
      permanentRoutes: permanentRaw.routes,
      home,
      portfolio,
      pages: { about: about.page, support: support.page },
      contact,
      siteDocuments: {
        "privacy-policy": sitePrivacy.document as LegalDocument,
        "terms-of-use": siteTerms.document as LegalDocument,
      },
      games: games.map((g) => g.entry),
    };

    // Cross-checks that need the whole repository.
    const routes = buildRouteIndex(repository);
    this.checkLinks(repository, routes, [
      ...about.links.map((l) => ({ ...l, file: "company/about.md" })),
      ...support.links.map((l) => ({ ...l, file: "company/support.md" })),
      ...sitePrivacy.renderedLinks.map((l) => ({ ...l, file: "company/privacy.md" })),
      ...siteTerms.renderedLinks.map((l) => ({ ...l, file: "company/terms.md" })),
      ...games.flatMap((g) => g.renderedLinks),
    ]);
    this.checkRedirects(repository.redirects, routes);
    this.checkPermanentRoutes(repository.permanentRoutes, repository.redirects, routes, repository.games);
    this.checkSiteDocumentsApproval([sitePrivacy.document, siteTerms.document]);

    return this.result(repository);
  }

  // -------------------------------------------------------------------------
  // Generic readers
  // -------------------------------------------------------------------------

  private result(repository: ContentRepository | null): LoadResult {
    return { repository, issues: this.c.issues, filesChecked: this.filesChecked };
  }

  private rel(absolute: string): string {
    return path.relative(this.root, absolute).split(path.sep).join("/");
  }

  private file(relativeToContent: string): string {
    return this.rel(path.join(this.contentDir, relativeToContent));
  }

  private readText(relativeToContent: string, entity: string, required: boolean): string | null {
    const absolute = path.join(this.contentDir, relativeToContent);
    const shown = this.file(relativeToContent);
    let stat: fs.Stats;
    try {
      stat = fs.lstatSync(absolute);
    } catch {
      if (required) {
        this.c.error(
          shown,
          entity,
          undefined,
          "Required file is missing.",
          "Create the file (see docs/content-management.md) or restore it from Git.",
        );
      }
      return null;
    }
    if (stat.isSymbolicLink() || !stat.isFile()) {
      this.c.error(
        shown,
        entity,
        undefined,
        "Must be a regular file (symbolic links are not allowed).",
        "Replace it with a regular file.",
      );
      return null;
    }
    this.filesChecked.push(shown);
    return fs.readFileSync(absolute, "utf8").replace(/^﻿/, "");
  }

  private readJson<T extends z.ZodType>(
    relativeToContent: string,
    entity: string,
    schema: T,
  ): z.output<T> | null {
    const text = this.readText(relativeToContent, entity, true);
    if (text === null) return null;
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch (error) {
      this.c.error(
        this.file(relativeToContent),
        entity,
        undefined,
        `Invalid JSON: ${describeJsonError(error as Error, text)}`,
        "Fix the syntax (commas between entries, double quotes around keys and text, no trailing comma). An editor with JSON support highlights the exact spot.",
      );
      return null;
    }
    return this.parse(schema, data, this.file(relativeToContent), entity);
  }

  private parse<T extends z.ZodType>(
    schema: T,
    data: unknown,
    file: string,
    entity: string,
  ): z.output<T> | null {
    const parsed = schema.safeParse(data, { reportInput: true });
    if (parsed.success) return parsed.data;
    for (const issue of parsed.error.issues) {
      const { message, fix } = describeZodIssue(issue);
      this.c.error(file, entity, formatFieldPath(issue.path) || undefined, message, fix);
    }
    return null;
  }

  // -------------------------------------------------------------------------
  // Settings and company content
  // -------------------------------------------------------------------------

  private readSiteSettings(): SiteSettings | null {
    const raw = this.readJson("settings/site.json", "settings:site", siteSettingsFile);
    if (!raw) return null;
    for (const [index, link] of raw.company.socialLinks.entries()) {
      const check = checkHref(link.href);
      if (check.ok && check.kind !== "https") {
        this.c.error(
          this.file("settings/site.json"),
          "settings:site",
          `company.socialLinks[${index}].href`,
          "Social links must be external https URLs.",
          "Use the full https:// address of the official profile.",
        );
      }
    }
    this.checkMediaFile(
      raw.seo.defaultSocialImage,
      true,
      this.file("settings/site.json"),
      "settings:site",
      "seo.defaultSocialImage",
    );
    return {
      url: siteConfig.url,
      locale: siteConfig.locale,
      company: {
        name: siteConfig.name,
        slogan: siteConfig.slogan,
        copyrightHolder: raw.company.copyrightHolder,
        socialLinks: raw.company.socialLinks,
        legalLines: raw.company.legalLines,
        description: raw.company.description,
      },
      seo: raw.seo,
    };
  }

  private readContact(): ContactInformation | null {
    const relative = "company/contact.json";
    const raw = this.readJson(relative, "page:contact", contactFile);
    if (!raw) return null;
    raw.addresses.forEach((address, index) => {
      if (!address.verified) {
        this.c.warn(
          this.file(relative),
          "page:contact",
          `addresses[${index}]`,
          `${address.email} is not verified and is not displayed.`,
          'Set "verified": true only after the mailbox exists and a test email was received.',
        );
      } else if (!address.email.toLowerCase().endsWith("@zillneuron.com")) {
        this.c.warn(
          this.file(relative),
          "page:contact",
          `addresses[${index}].email`,
          "This address is not on the zillneuron.com domain.",
          "Use a company address unless the owner approved an exception.",
        );
      }
    });
    return {
      title: raw.title,
      status: raw.status,
      plannedMilestone: raw.plannedMilestone,
      intro: raw.intro,
      eyebrow: raw.eyebrow,
      supportPrompt: raw.supportPrompt,
      addresses: raw.addresses
        .filter((a) => a.verified)
        .map(({ purpose, label, email }) => ({ purpose, label, email })),
    };
  }

  private readCompanyPage(id: CompanyPageId): { page: CompanyPage; links: LinkReference[] } | null {
    const relative = `company/${id}.md`;
    const entity = `page:${id}`;
    const text = this.readText(relative, entity, true);
    if (text === null) return null;
    const split = splitFrontmatter(text);
    if (!split.ok) {
      this.c.error(this.file(relative), entity, "frontmatter", split.problem.message, split.problem.fix);
      return null;
    }
    const meta = this.parse(companyPageFrontmatter, split.data, this.file(relative), entity);
    const body = split.body.trim();
    const { problems, links } = validateMarkdownBody(split.body, split.bodyStartLine);
    for (const problem of problems) {
      this.c.error(
        this.file(relative),
        entity,
        problem.line ? `body (line ${problem.line})` : "body",
        problem.message,
        problem.fix,
      );
    }
    if (!meta || problems.length > 0) return null;
    if (meta.status !== "placeholder" && body.length === 0) {
      this.c.add({
        severity: "publication-error",
        file: this.file(relative),
        entity,
        field: "body",
        message: `A ${meta.status} page needs content.`,
        fix: 'Write the page body, or set status: "placeholder".',
      });
    }
    return {
      page: {
        id,
        title: meta.title,
        description: meta.description,
        status: meta.status,
        plannedMilestone: meta.plannedMilestone,
        eyebrow: meta.eyebrow,
        lead: meta.lead,
        body: body ? { source: body } : null,
      },
      links,
    };
  }

  /**
   * Read a legal/support document. Draft bodies are validated for safety and
   * then DISCARDED — they never enter the repository, so they cannot leak.
   */
  private readDocument(
    relative: string,
    expectedType: ResourceDocumentType,
    scope: ResourceDocument["appliesTo"],
    required: boolean,
  ): { document: ResourceDocument; renderedLinks: LinkReference[] } | null {
    const expectedAppliesTo = scope.kind === "site" ? "site" : scope.gameId;
    const entity =
      scope.kind === "site" ? `document:site/${expectedType}` : `document:${scope.gameId}/${expectedType}`;
    const shown = this.file(relative);
    const text = this.readText(relative, entity, required);
    if (text === null) return null;
    const split = splitFrontmatter(text);
    if (!split.ok) {
      this.c.error(shown, entity, "frontmatter", split.problem.message, split.problem.fix);
      return null;
    }
    const meta = this.parse(documentFrontmatter, split.data, shown, entity);
    const { problems, links } = validateMarkdownBody(split.body, split.bodyStartLine);
    for (const problem of problems) {
      this.c.error(
        shown,
        entity,
        problem.line ? `body (line ${problem.line})` : "body",
        problem.message,
        problem.fix,
      );
    }
    if (!meta || problems.length > 0) return null;

    let valid = true;
    if (meta.type !== expectedType) {
      this.c.error(
        shown,
        entity,
        "type",
        `The type "${meta.type}" does not match the file name (expected "${expectedType}").`,
        `Set type: ${expectedType}, or rename the file.`,
      );
      valid = false;
    }
    if (meta.appliesTo !== expectedAppliesTo) {
      this.c.error(
        shown,
        entity,
        "appliesTo",
        `appliesTo is "${meta.appliesTo}" but this file belongs to "${expectedAppliesTo}".`,
        `Set appliesTo: ${expectedAppliesTo}.`,
      );
      valid = false;
    }
    const body = split.body.trim();
    if (meta.status === "approved") {
      if (body.includes(TEMPLATE_MARKER)) {
        this.c.error(
          shown,
          entity,
          "body",
          "An approved document still contains template placeholders (REPLACE: …).",
          "Replace every placeholder with approved text, or set status back to draft.",
        );
        valid = false;
      }
      if (body.length === 0) {
        this.c.error(
          shown,
          entity,
          "body",
          "An approved document must have content.",
          'Add the approved text, or set status back to "placeholder".',
        );
        valid = false;
      }
      if (meta.lastUpdated > todayIso()) {
        this.c.warn(
          shown,
          entity,
          "lastUpdated",
          "lastUpdated is in the future.",
          "Use the date the text was last changed.",
        );
      }
    } else if (meta.status === "placeholder" && body.length > 0) {
      this.c.warn(
        shown,
        entity,
        "body",
        "A placeholder document has text, which is not shown.",
        'Use status: "draft" while writing; "approved" once the owner approves it.',
      );
    }
    if (!valid) return null;

    const base = {
      type: meta.type,
      appliesTo: scope,
      title: meta.title,
      plannedMilestone: meta.plannedMilestone,
    };
    const document: ResourceDocument =
      meta.status === "approved"
        ? {
            ...base,
            status: "approved",
            effectiveDate: meta.effectiveDate,
            lastUpdated: meta.lastUpdated,
            versionLabel: meta.version,
            body: { source: body },
          }
        : { ...base, status: meta.status };
    return { document, renderedLinks: meta.status === "approved" ? links : [] };
  }

  /** Equal displayOrder values are allowed (title decides) but usually unintended. */
  private checkDisplayOrder(games: Game[]): void {
    const seen = new Map<number, Game>();
    for (const game of games.filter((g) => g.publication === "published")) {
      const other = seen.get(game.displayOrder);
      if (other) {
        this.c.warn(
          this.file(`games/${game.slug}/game.json`),
          `game:${game.slug}`,
          "displayOrder",
          `displayOrder ${game.displayOrder} is also used by "${other.slug}"; the two are ordered by title.`,
          "Give each published game its own displayOrder.",
        );
      } else {
        seen.set(game.displayOrder, game);
      }
    }
  }

  private checkSiteDocumentsApproval(documents: ResourceDocument[]): void {
    const pending = documents.filter((d) => d.status !== "approved");
    if (pending.length > 0) {
      this.c.warn(
        "content/company",
        "site",
        undefined,
        `Website ${pending.map((d) => d.title).join(" and ")} ${pending.length > 1 ? "are" : "is"} not approved yet; placeholders are shown.`,
        "Approved legal text is required before launch (W07).",
      );
    }
  }

  // -------------------------------------------------------------------------
  // Games
  // -------------------------------------------------------------------------

  private readGames(): { entry: GameEntry; renderedLinks: (LinkReference & { file: string })[] }[] {
    const gamesDir = path.join(this.contentDir, "games");
    if (!isDirectory(gamesDir)) {
      this.c.error(
        this.rel(gamesDir),
        undefined,
        undefined,
        "The games directory is missing.",
        "Restore content/games/ from Git.",
      );
      return [];
    }
    const entries: { entry: GameEntry; renderedLinks: (LinkReference & { file: string })[] }[] = [];
    const byInternalId = new Map<string, string>();

    for (const dirent of fs
      .readdirSync(gamesDir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))) {
      const shown = this.rel(path.join(gamesDir, dirent.name));
      if (IGNORED_NAMES.has(dirent.name)) continue;
      if (dirent.isSymbolicLink()) {
        this.c.error(
          shown,
          undefined,
          undefined,
          "Symbolic links are not allowed in content.",
          "Replace the link with a real folder.",
        );
        continue;
      }
      if (!dirent.isDirectory()) {
        this.c.warn(
          shown,
          undefined,
          undefined,
          "Unexpected file in content/games/ (ignored).",
          "Each game lives in its own folder: content/games/<slug>/game.json.",
        );
        continue;
      }
      if (!SLUG_PATTERN.test(dirent.name) || !isValidGameSlug(dirent.name)) {
        this.c.error(
          shown,
          undefined,
          undefined,
          `"${dirent.name}" is not a valid game folder name (or is reserved).`,
          'Rename the folder to the game\'s slug: lowercase letters, digits and hyphens, e.g. "my-game".',
        );
        continue;
      }
      const loaded = this.readGame(dirent.name);
      if (!loaded) {
        this.failedGameSlugs.add(dirent.name);
        continue;
      }
      const previous = byInternalId.get(loaded.entry.game.internalId);
      if (previous) {
        this.c.error(
          this.file(`games/${dirent.name}/game.json`),
          `game:${dirent.name}`,
          "internalId",
          `internalId "${loaded.entry.game.internalId}" is already used by content/games/${previous}.`,
          "Every game needs its own permanent internalId.",
        );
        continue;
      }
      byInternalId.set(loaded.entry.game.internalId, dirent.name);
      entries.push(loaded);
    }
    return entries;
  }

  private readGame(
    directory: string,
  ): { entry: GameEntry; renderedLinks: (LinkReference & { file: string })[] } | null {
    const relDir = `games/${directory}`;
    const entity = `game:${directory}`;
    const gameJson = `${relDir}/game.json`;

    for (const name of fs.readdirSync(path.join(this.contentDir, relDir))) {
      if (!GAME_FILES.has(name) && !IGNORED_NAMES.has(name)) {
        this.c.warn(
          this.file(`${relDir}/${name}`),
          entity,
          undefined,
          "Unknown file in a game folder (ignored).",
          `Allowed files: ${[...GAME_FILES].join(", ")}. Features and FAQ belong in game.json.`,
        );
      }
    }

    const raw = this.readJson(gameJson, entity, gameFile);
    if (!raw) return null;
    const shown = this.file(gameJson);
    if (raw.slug !== directory) {
      this.c.error(
        shown,
        entity,
        "slug",
        `The slug "${raw.slug}" does not match the folder name "${directory}".`,
        `Rename the folder to content/games/${raw.slug}/, or set "slug": "${directory}". Renaming a public slug needs a redirect (docs/content-management.md).`,
      );
      return null;
    }

    const isPublicSurface = raw.publication !== "draft";
    const isPromotional = raw.publication === "published";
    this.checkGamePublication(raw, shown, entity, isPromotional);
    this.checkGameCombinations(raw, shown, entity, isPublicSurface);
    this.checkTemplateMarkers(raw, shown, entity, isPublicSurface);
    const mediaOk = this.checkGameMedia(raw, shown, entity, isPublicSurface);

    // Long description (optional).
    let fullDescription: Game["fullDescription"] = null;
    const renderedLinks: (LinkReference & { file: string })[] = [];
    const descriptionText = this.readText(`${relDir}/description.md`, entity, false);
    if (descriptionText !== null) {
      const { problems, links } = validateMarkdownBody(descriptionText);
      for (const problem of problems) {
        this.c.error(
          this.file(`${relDir}/description.md`),
          entity,
          problem.line ? `line ${problem.line}` : undefined,
          problem.message,
          problem.fix,
        );
      }
      if (problems.length > 0) return null;
      if (descriptionText.trim()) fullDescription = { source: descriptionText.trim() };
      if (descriptionText.includes(TEMPLATE_MARKER)) {
        this.c.publication(
          isPromotional,
          this.file(`${relDir}/description.md`),
          entity,
          undefined,
          "description.md is still the template placeholder (REPLACE: …).",
          "Write the description, or delete the file if the game has none.",
        );
      }
      if (isPromotional)
        renderedLinks.push(...links.map((l) => ({ ...l, file: `${relDir}/description.md` })));
    }
    if (raw.appearance.sections.includes("description") && !fullDescription) {
      this.c.publication(
        isPromotional,
        shown,
        entity,
        "appearance.sections",
        'The "description" section is listed but description.md is missing or empty.',
        `Create ${relDir}/description.md, or remove "description" from appearance.sections.`,
      );
    }

    // Permanent resources.
    const documents: GameEntry["documents"] = {};
    const required = [
      ...REQUIRED_GAME_DOCUMENTS,
      ...(raw.accountDeletionApplicable ? (["account-deletion"] as const) : []),
    ];
    let documentsOk = true;
    for (const [fileName, type] of Object.entries(DOCUMENT_FILES) as [
      keyof typeof DOCUMENT_FILES,
      ResourceDocumentType,
    ][]) {
      const relative = `${relDir}/${fileName}`;
      const exists = fs.existsSync(path.join(this.contentDir, relative));
      if (!required.includes(type)) {
        if (exists) {
          this.c.error(
            this.file(relative),
            entity,
            "accountDeletionApplicable",
            "delete-account.md exists but accountDeletionApplicable is false.",
            "Set accountDeletionApplicable to true if players can have accounts, or delete the file. Removing a published deletion page needs a redirect.",
          );
          documentsOk = false;
        }
        continue;
      }
      if (!exists) {
        this.c.publication(
          isPublicSurface,
          this.file(relative),
          entity,
          undefined,
          `Required ${type} document is missing.`,
          `Create ${relative} with status: placeholder (copy the frontmatter from another game).`,
        );
        continue;
      }
      const loaded = this.readDocument(relative, type, { kind: "game", gameId: raw.internalId }, true);
      if (!loaded) {
        documentsOk = false;
        continue;
      }
      documents[type] = loaded.document;
      renderedLinks.push(...loaded.renderedLinks.map((l) => ({ ...l, file: relative })));
    }
    if (!mediaOk || !documentsOk) return null;

    const pending = required.filter((type) => documents[type] && documents[type]?.status !== "approved");
    if (isPublicSurface && pending.length > 0) {
      this.c.warn(
        shown,
        entity,
        undefined,
        `${raw.shortName}: ${pending.join(", ")} not approved yet; placeholders are shown at the permanent URLs.`,
        "Approved legal and support text is required before store release (W07).",
      );
    }

    return { entry: { game: toGame(raw, fullDescription), documents }, renderedLinks };
  }

  /**
   * Field combinations that are allowed but probably unintended, plus store
   * links that need the owner's confirmation. Business decisions (postponing a
   * release, returning a game to development, unpublishing) are never blocked.
   */
  private checkGameCombinations(raw: GameFile, file: string, entity: string, isPublicSurface: boolean): void {
    const prerelease = ["in-development", "coming-soon", "alpha", "beta"].includes(raw.lifecycle);
    raw.platforms.forEach((platform, index) => {
      if (platform.status === "live" && platform.storeUrl && !platform.storeUrlConfirmed) {
        this.c.publication(
          isPublicSurface,
          file,
          entity,
          `platforms[${index}].storeUrlConfirmed`,
          `The ${platform.platform} store link has not been confirmed. Validation checks only the URL format; it cannot tell whether the listing exists or belongs to ZillNeuron.`,
          "Open the URL in a browser, confirm it is the public listing under the ZillNeuron developer account, then set storeUrlConfirmed to true.",
        );
      }
      if (platform.status === "live" && raw.lifecycle === "discontinued") {
        this.c.warn(
          file,
          entity,
          `platforms[${index}].status`,
          `A discontinued game still lists ${platform.platform} as live; no store link is shown for discontinued games.`,
          'Set the platform status to "removed", or change the lifecycle if the game is still distributed.',
        );
      }
      if (platform.status === "live" && prerelease) {
        // W04-R02: a pre-release game with a public store listing would be shown as both
        // "upcoming" and downloadable. Staged releases are modelled as lifecycle "released"
        // with the remaining platforms "coming-soon".
        this.c.publication(
          isPublicSurface,
          file,
          entity,
          `platforms[${index}].status`,
          `${platform.platform} is live while the lifecycle is "${raw.lifecycle}". A pre-release game cannot be offered in a store: it would appear both as upcoming and as downloadable.`,
          'If the game has launched on this platform, set lifecycle to "released" (other platforms can stay "coming-soon"). Otherwise set the platform status to "testing" or "coming-soon".',
        );
      }
    });
    if (raw.publication !== "published" || raw.archived || raw.lifecycle === "discontinued") {
      if (raw.featured && raw.publication !== "draft") {
        this.c.warn(
          file,
          entity,
          "featured",
          "featured has no effect: only published, non-archived, non-discontinued games are featured.",
          "Set featured to false to keep the file clear, or publish the game.",
        );
      }
    }
    if (raw.releaseDate) {
      const today = new Date().toISOString().slice(0, 10);
      if (raw.lifecycle === "released" && raw.releaseDate > today) {
        this.c.warn(
          file,
          entity,
          "releaseDate",
          "The game is released but its release date is in the future.",
          "Correct the release date or the lifecycle.",
        );
      }
      if (prerelease && raw.releaseDate < today) {
        this.c.warn(
          file,
          entity,
          "releaseDate",
          "The release date has passed but the game is not released.",
          "Update the release date (if postponed) or the lifecycle.",
        );
      }
    }
  }

  /** Template placeholders ("REPLACE: …") must be replaced before anything is public. */
  private checkTemplateMarkers(raw: GameFile, file: string, entity: string, isPublicSurface: boolean): void {
    for (const field of findTemplateMarkers(raw)) {
      this.c.publication(
        isPublicSurface,
        file,
        entity,
        field,
        "This value is still a template placeholder (REPLACE: …).",
        "Replace it with real, approved text.",
      );
    }
  }

  private checkGamePublication(raw: GameFile, file: string, entity: string, isPromotional: boolean): void {
    if (!raw.shortDescription) {
      this.c.publication(
        isPromotional,
        file,
        entity,
        "shortDescription",
        "A short description is required before the game page is published.",
        "Add one or two sentences describing the game.",
      );
    }
    if (raw.appearance.sections.includes("gameplay") && !raw.gameplay) {
      this.c.publication(
        isPromotional,
        file,
        entity,
        "gameplay",
        'The "gameplay" section is listed but gameplay text is empty.',
        'Write the gameplay text, or remove "gameplay" from appearance.sections.',
      );
    }
    if (!isPromotional) return;
    if (raw.appearance.sections.includes("features") && raw.features.length === 0) {
      this.c.warn(
        file,
        entity,
        "features",
        'The "features" section is listed but there are no features; it is hidden.',
        'Add features, or remove "features" from appearance.sections.',
      );
    }
    if (raw.appearance.sections.includes("faq") && raw.faq.length === 0) {
      this.c.warn(
        file,
        entity,
        "faq",
        'The "faq" section is listed but there are no questions; it is hidden.',
        'Add questions, or remove "faq" from appearance.sections.',
      );
    }
    if (raw.appearance.sections.includes("screenshots") && raw.media.screenshots.length === 0) {
      this.c.warn(
        file,
        entity,
        "media.screenshots",
        raw.media.placeholderScreenshotCount > 0
          ? `No approved screenshots yet; ${raw.media.placeholderScreenshotCount} labelled placeholder frames are shown.`
          : "No screenshots; the screenshots section is hidden.",
        "Add approved screenshots under public/games/<slug>/screenshots/ and list them in media.screenshots.",
      );
    }
    if (raw.lifecycle === "released" && !raw.platforms.some((p) => p.status === "live")) {
      this.c.warn(
        file,
        entity,
        "lifecycle",
        'The game is "released" but no platform is "live", so it is not listed as available.',
        "Add the live platform with its public store URL.",
      );
    }
  }

  private checkGameMedia(raw: GameFile, file: string, entity: string, isPublicSurface: boolean): boolean {
    let ok = true;
    const assets: [string, MediaAsset | null | undefined][] = [
      ["media.icon", raw.media.icon],
      ["media.logo", raw.media.logo],
      ["media.hero", raw.media.hero],
      ["media.promo", raw.media.promo],
      ["media.socialImage", raw.media.socialImage],
      ["seo.socialImage", raw.seo.socialImage],
      ...raw.media.screenshots.map((s, i): [string, MediaAsset] => [`media.screenshots[${i}]`, s]),
    ];
    for (const [field, asset] of assets) {
      if (!asset) continue;
      if (!asset.src.startsWith(`/games/${raw.slug}/`)) {
        this.c.error(
          file,
          entity,
          `${field}.src`,
          `Game media must live in this game's folder (/games/${raw.slug}/…).`,
          `Move the file to public/games/${raw.slug}/ and update the path.`,
        );
        ok = false;
        continue;
      }
      if (!isPublicSurface) {
        this.c.error(
          file,
          entity,
          `${field}.src`,
          "A draft game references public media. Files in public/ are downloadable by anyone, even for drafts.",
          "Remove the reference and keep draft media outside public/ until the game is announced.",
        );
        ok = false;
        continue;
      }
      this.checkMediaFile(asset, isPublicSurface, file, entity, field);
    }
    return ok;
  }

  private checkMediaFile(
    asset: MediaAsset | null | undefined,
    isPublic: boolean,
    file: string,
    entity: string,
    field: string,
  ): void {
    if (!asset) return;
    const absolute = path.join(this.publicDir, ...asset.src.split("/").filter(Boolean));
    if (!absolute.startsWith(this.publicDir + path.sep) || !isFile(absolute)) {
      this.c.publication(
        isPublic,
        file,
        entity,
        `${field}.src`,
        `Media file not found: public${asset.src}`,
        "Add the approved file at that path, or correct the path (paths are case-sensitive on the server).",
      );
      return;
    }
    // W06: declared size must match the file, or frames would distort or crop it.
    const actual = readImageSize(absolute);
    if (actual && (actual.width !== asset.width || actual.height !== asset.height)) {
      this.c.publication(
        isPublic,
        file,
        entity,
        `${field}.width`,
        `Declared size ${asset.width} × ${asset.height} does not match the file (${actual.width} × ${actual.height}).`,
        `Set "width": ${actual.width} and "height": ${actual.height}.`,
      );
    }
    const extension = path.extname(absolute).slice(1).toLowerCase().replace("jpg", "jpeg");
    if (actual && actual.format !== extension) {
      this.c.publication(
        isPublic,
        file,
        entity,
        `${field}.src`,
        `The file is a ${actual.format.toUpperCase()} image but its name ends in .${path.extname(absolute).slice(1)}.`,
        "Rename the file to match its format (or re-export it), then update the path.",
      );
    }
  }

  /**
   * public/ is served to everyone. Each public/games/<slug>/ folder must
   * belong to a non-draft game; unreferenced files are reported.
   */
  private checkPublicMedia(games: { entry: GameEntry }[]): void {
    const publicGames = path.join(this.publicDir, "games");
    if (!isDirectory(publicGames)) return;
    const bySlug = new Map(games.map((g) => [g.entry.game.slug, g.entry.game]));
    for (const dirent of fs.readdirSync(publicGames, { withFileTypes: true })) {
      if (IGNORED_NAMES.has(dirent.name) || this.ignoredPublicGames.has(dirent.name)) continue;
      const shown = this.rel(path.join(publicGames, dirent.name));
      const game = bySlug.get(dirent.name);
      if (!dirent.isDirectory() || !game || game.publication === "draft") {
        this.c.error(
          shown,
          undefined,
          undefined,
          "Media in public/ for a draft or unknown game. Everything in public/ is downloadable by anyone, even if no page links to it.",
          "Move these files out of public/ (keep confidential media in private storage) until the game is announced.",
        );
        continue;
      }
      const referenced = new Set(gameMediaPaths(game));
      for (const { absolute, symlink } of listEntries(path.join(publicGames, dirent.name))) {
        const name = path.basename(absolute);
        if (IGNORED_NAMES.has(name)) continue;
        if (symlink) {
          this.c.error(
            this.rel(absolute),
            `game:${game.slug}`,
            undefined,
            "Symbolic links are not allowed in public/.",
            "Replace the link with the real, approved file.",
          );
          continue;
        }
        if (!PUBLIC_MEDIA_EXTENSIONS.test(name)) {
          this.c.error(
            this.rel(absolute),
            `game:${game.slug}`,
            undefined,
            "Unsupported file type in a public game media folder (only png, jpg, jpeg, webp, avif).",
            "Remove the file. Source files (psd, svg, video, archives, documents) do not belong in public/.",
          );
          continue;
        }
        const src = `/${path.relative(this.publicDir, absolute).split(path.sep).join("/")}`;
        if (!referenced.has(src)) {
          this.c.warn(
            this.rel(absolute),
            `game:${game.slug}`,
            undefined,
            "This public file is not referenced by game.json.",
            "Remove it if it is not meant to be public, or reference it in game.json.",
            "public-unreferenced",
          );
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // Cross-checks
  // -------------------------------------------------------------------------

  private checkLinks(
    repository: ContentRepository,
    routes: Set<string>,
    markdownLinks: (LinkReference & { file: string })[],
  ): void {
    const check = (href: string, file: string, entity: string, field: string) => {
      const result = checkHref(href);
      if (!result.ok || result.kind !== "internal") return; // unsafe links are reported by schemas
      const target = internalPathOf(href);
      if ([...this.failedGameSlugs].some((slug) => target.startsWith(`/games/${slug}`))) return;
      if (!routes.has(target)) {
        this.c.error(
          file,
          entity,
          field,
          `The link "${href}" does not point to a public page.`,
          "Fix the path, publish the target page, or remove the link.",
        );
      }
    };
    const nav = this.file("settings/navigation.json");
    repository.navigation.main.forEach((item, i) => {
      check(item.href, nav, "settings:navigation", `main[${i}].href`);
      if ("children" in item)
        item.children.forEach((child, j) =>
          check(child.href, nav, "settings:navigation", `main[${i}].children[${j}].href`),
        );
    });
    repository.navigation.footer.forEach((item, i) =>
      check(item.href, nav, "settings:navigation", `footer[${i}].href`),
    );
    const home = this.file("company/home.json");
    check(repository.home.hero.primaryAction.href, home, "page:home", "hero.primaryAction.href");
    if (repository.home.hero.secondaryAction)
      check(repository.home.hero.secondaryAction.href, home, "page:home", "hero.secondaryAction.href");
    if (repository.home.about.link)
      check(repository.home.about.link.href, home, "page:home", "about.link.href");
    check(
      repository.portfolio.upcoming.emptyLink.href,
      this.file("company/portfolio.json"),
      "page:portfolio",
      "upcoming.emptyLink.href",
    );
    if (repository.contact.supportPrompt)
      check(
        repository.contact.supportPrompt.link.href,
        this.file("company/contact.json"),
        "page:contact",
        "supportPrompt.link.href",
      );
    for (const link of markdownLinks) {
      check(link.href, this.file(link.file), "markdown", link.line ? `body (line ${link.line})` : "body");
    }
  }

  private checkRedirects(redirects: RedirectDefinition[], routes: Set<string>): void {
    const file = this.file("settings/redirects.json");
    const sources = new Map<string, RedirectDefinition>();
    redirects.forEach((redirect, index) => {
      const field = `redirects[${index}]`;
      if (sources.has(redirect.source)) {
        this.c.error(
          file,
          "settings:redirects",
          `${field}.source`,
          `"${redirect.source}" is redirected twice.`,
          "Keep one redirect per source path.",
        );
      }
      sources.set(redirect.source, redirect);
      if (routes.has(redirect.source)) {
        this.c.error(
          file,
          "settings:redirects",
          `${field}.source`,
          `"${redirect.source}" is an existing page; the redirect would hide it.`,
          "Remove the redirect, or unpublish the page first.",
        );
      }
      if (
        redirect.source === "/" ||
        reservedPathPrefixes.some((p) => redirect.source === p || redirect.source.startsWith(`${p}/`))
      ) {
        this.c.error(
          file,
          "settings:redirects",
          `${field}.source`,
          `"${redirect.source}" is a reserved path.`,
          "Redirect only retired public page paths.",
        );
      }
    });
    redirects.forEach((redirect, index) => {
      const field = `redirects[${index}].destination`;
      const seen = new Set<string>([redirect.source]);
      let target = redirect.destination;
      let hops = 1;
      while (sources.has(target) && !seen.has(target)) {
        seen.add(target);
        target = sources.get(target)?.destination ?? target;
        hops += 1;
      }
      if (seen.has(target)) {
        this.c.error(
          file,
          "settings:redirects",
          field,
          `Redirect loop starting at "${redirect.source}".`,
          "Point every redirect directly at a page that exists.",
        );
      } else if (!routes.has(target)) {
        this.c.error(
          file,
          "settings:redirects",
          field,
          `"${redirect.destination}" does not lead to a public page.`,
          "Redirect to a page that exists (e.g. the game's new slug or /games).",
        );
      } else if (hops > 1) {
        this.c.warn(
          file,
          "settings:redirects",
          field,
          `"${redirect.source}" reaches "${target}" through ${hops} redirects.`,
          `Point it directly at "${target}".`,
        );
      }
    });
  }

  private checkPermanentRoutes(
    permanent: PermanentRoute[],
    redirects: RedirectDefinition[],
    routes: Set<string>,
    games: GameEntry[],
  ): void {
    const file = this.file("settings/permanent-routes.json");
    const redirected = new Set(redirects.map((r) => r.source));
    const seen = new Set<string>();
    const idBySlug = new Map(games.map((e) => [e.game.slug, e.game.internalId]));
    const knownIds = new Set(games.map((e) => e.game.internalId));
    const inFailedGame = (p: string) =>
      [...this.failedGameSlugs].some((slug) => p === `/games/${slug}` || p.startsWith(`/games/${slug}/`));
    const error = (index: number, message: string, fix: string) =>
      this.c.error(file, "settings:permanent-routes", `routes[${index}]`, message, fix);

    permanent.forEach((route, index) => {
      if (inFailedGame(route.path)) return; // root cause already reported for that game
      if (seen.has(route.path)) {
        error(index, `"${route.path}" is listed twice.`, "Remove the duplicate.");
      }
      seen.add(route.path);
      const kind = resourceKind(route.path);
      const slug = gameSlugOf(route.path);

      // W04-R01: a per-game legal/support URL belongs to ONE game, identified by its stable
      // internalId (not its slug, which can be renamed).
      if (kind?.scope === "game" && !route.gameId) {
        error(
          index,
          `Permanent ${kind.type} URL "${route.path}" does not say which game it belongs to.`,
          `Add "gameId": "<the game's internalId>" to this entry.`,
        );
      }
      if (route.gameId) {
        if (!slug) {
          error(index, `"${route.path}" is not a game URL, so gameId does not apply.`, "Remove gameId.");
        } else if (!knownIds.has(route.gameId)) {
          error(
            index,
            `gameId "${route.gameId}" is not the internalId of any game in content/games/.`,
            "Use the internalId from the game's game.json (it never changes when the slug is renamed).",
          );
        } else if (idBySlug.has(slug) && idBySlug.get(slug) !== route.gameId) {
          error(
            index,
            `"${route.path}" now belongs to the game "${idBySlug.get(slug)}", not to "${route.gameId}". A legal URL published for one game must never show another game's document.`,
            "Keep the original game at this slug, or (if the game was renamed) redirect this URL to the same game's new URL and give the slug to the other game only after owner review.",
          );
        }
      }

      if (kind && redirected.has(route.path)) {
        const destination = followRedirects(route.path, redirects);
        const destinationKind = destination ? resourceKind(destination) : null;
        const sameKind =
          destinationKind !== null &&
          destinationKind.type === kind.type &&
          destinationKind.scope === kind.scope;
        if (!destination || !routes.has(destination) || !sameKind) {
          const sharedPolicy = destinationKind?.scope === "site" && kind.scope === "game";
          error(
            index,
            sharedPolicy
              ? `Permanent ${kind.type} URL "${route.path}" is redirected to the website-wide "${destination}". A shared company document may cover a game only when that is explicitly established and approved; this is not supported yet (W07).`
              : `Permanent ${kind.type} URL "${route.path}" is redirected to "${destination ?? "?"}", which is not an equivalent ${kind.type} resource.`,
            `Redirect it to the same game's ${kind.type} page at its new location (/games/<new-slug>/${kind.type}).`,
          );
          return;
        }
        const destinationSlug = destination ? gameSlugOf(destination) : null;
        if (kind.scope === "game" && route.gameId && destinationSlug) {
          const destinationId = idBySlug.get(destinationSlug);
          if (destinationId !== route.gameId) {
            error(
              index,
              `Permanent ${kind.type} URL "${route.path}" belongs to "${route.gameId}" but is redirected to "${destination}", which is the ${kind.type} page of "${destinationId ?? "?"}". Another game's document cannot satisfy this game's obligation.`,
              `Redirect it to the ${kind.type} page of the game whose internalId is "${route.gameId}".`,
            );
          }
        }
        return;
      }
      if (!routes.has(route.path) && !redirected.has(route.path)) {
        error(
          index,
          `Permanent URL "${route.path}" would stop working (${route.reason}).`,
          "Restore the page (e.g. keep the game non-draft and the document file present), or add a redirect in settings/redirects.json. Remove the entry only with owner approval.",
        );
      }
    });
  }
}

// ---------------------------------------------------------------------------
// Route index (production visibility — draft preview never affects validation)
// ---------------------------------------------------------------------------

export function buildRouteIndex(repository: Pick<ContentRepository, "games">): Set<string> {
  const routes = new Set(staticRoutes.map((r) => r.path));
  for (const { game, documents } of repository.games) {
    if (game.publication === "published") routes.add(gamePath(game.slug));
    for (const sub of gameSubRoutes) {
      const document = documents[subRouteDocumentType[sub]];
      if (document && isResourceAvailable(game, document.status)) routes.add(gamePath(game.slug, sub));
    }
  }
  return routes;
}

// ---------------------------------------------------------------------------
// Mapping
// ---------------------------------------------------------------------------

function toGame(raw: GameFile, fullDescription: Game["fullDescription"]): Game {
  return {
    internalId: raw.internalId,
    slug: raw.slug,
    title: raw.title,
    shortName: raw.shortName,
    subtitle: raw.subtitle,
    category: raw.category,
    genres: raw.genres,
    shortDescription: raw.shortDescription,
    fullDescription,
    developer: raw.developer,
    publisher: raw.publisher,
    lifecycle: raw.lifecycle,
    publication: raw.publication,
    archived: raw.archived,
    featured: raw.featured,
    displayOrder: raw.displayOrder,
    releaseDate: raw.releaseDate,
    gameplay: raw.gameplay,
    ...(raw.gameplayTitle ? { gameplayTitle: raw.gameplayTitle } : {}),
    features: raw.features,
    faq: raw.faq,
    media: {
      icon: raw.media.icon,
      logo: raw.media.logo,
      hero: raw.media.hero,
      promo: raw.media.promo,
      socialImage: raw.media.socialImage,
      screenshots: [...raw.media.screenshots].sort((a, b) => a.order - b.order),
      placeholderScreenshotCount: raw.media.placeholderScreenshotCount,
      trailer: raw.media.trailer,
    },
    platforms: raw.platforms,
    appearance: raw.appearance,
    accountDeletionApplicable: raw.accountDeletionApplicable,
    seo: { title: raw.seo.title, description: raw.seo.description, socialImage: raw.seo.socialImage ?? null },
  };
}

function gameMediaPaths(game: Game): string[] {
  const { icon, logo, hero, promo, socialImage, screenshots } = game.media;
  return [icon, logo, hero, promo, socialImage, game.seo.socialImage, ...screenshots]
    .filter((asset): asset is MediaAsset => Boolean(asset))
    .map((asset) => asset.src);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function describeZodIssue(issue: z.core.$ZodIssue): { message: string; fix: string } {
  if (issue.code === "custom" || issue.message.includes(FIX_SEPARATOR)) {
    const [message = issue.message, fix = "Correct the value as described."] =
      issue.message.split(FIX_SEPARATOR);
    return { message, fix };
  }
  const missing = "input" in issue && issue.input === undefined;
  if (
    missing &&
    (issue.code === "invalid_type" || issue.code === "invalid_value" || issue.code === "invalid_union")
  ) {
    const allowed =
      issue.code === "invalid_value"
        ? ` Allowed: ${issue.values.map((v) => JSON.stringify(v)).join(", ")}.`
        : "";
    return { message: "Required field is missing.", fix: `Add this field.${allowed}` };
  }
  switch (issue.code) {
    case "unrecognized_keys":
      return {
        message: `Unknown field(s): ${issue.keys.join(", ")}.`,
        fix: "Remove or rename them — check the spelling against docs/content-management.md.",
      };
    case "invalid_type":
      return { message: `Wrong type: ${issue.message}.`, fix: `Use a value of type ${issue.expected}.` };
    case "invalid_value":
      return {
        message: `Invalid value. Allowed: ${issue.values.map((v) => JSON.stringify(v)).join(", ")}.`,
        fix: "Use one of the allowed values exactly (lowercase, with hyphens).",
      };
    case "invalid_union":
      return {
        message: "The value does not match any allowed shape.",
        fix: "Compare it with the examples in docs/content-management.md.",
      };
    case "too_small":
      return issue.origin === "string" && issue.minimum === 1
        ? { message: "Must not be empty.", fix: "Provide a value." }
        : {
            message: issue.message,
            fix: `Use at least ${String(issue.minimum)} ${issue.origin === "array" ? "item(s)" : "character(s) / as the minimum"}.`,
          };
    case "too_big":
      return {
        message: issue.message,
        fix: `Use at most ${String(issue.maximum)} ${issue.origin === "array" ? "item(s)" : issue.origin === "string" ? "characters" : ""}.`.trim(),
      };
    default:
      return { message: issue.message, fix: "Correct the value as described." };
  }
}

function describeJsonError(error: Error, text: string): string {
  const position = /position (\d+)/.exec(error.message);
  if (position && !/line \d+/.test(error.message)) {
    const offset = Number(position[1]);
    const before = text.slice(0, offset).split("\n");
    return `${error.message} (line ${before.length}, column ${(before.at(-1)?.length ?? 0) + 1})`;
  }
  return error.message;
}

function isDirectory(absolute: string): boolean {
  try {
    const stat = fs.lstatSync(absolute);
    return stat.isDirectory() && !stat.isSymbolicLink();
  } catch {
    return false;
  }
}

function isFile(absolute: string): boolean {
  try {
    return fs.statSync(absolute).isFile();
  } catch {
    return false;
  }
}

const PUBLIC_MEDIA_EXTENSIONS = /^[a-z0-9][a-z0-9._-]*\.(?:png|jpe?g|webp|avif)$/;

/** Files below a directory; symbolic links are reported, never followed. */
function listEntries(directory: string): { absolute: string; symlink: boolean }[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((dirent) => {
    const absolute = path.join(directory, dirent.name);
    if (dirent.isSymbolicLink()) return [{ absolute, symlink: true }];
    return dirent.isDirectory() ? listEntries(absolute) : [{ absolute, symlink: false }];
  });
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Slug of a /games/<slug>[/…] URL, or null. */
export function gameSlugOf(urlPath: string): string | null {
  const match = /^\/games\/([a-z0-9-]+)(?:\/|$)/.exec(urlPath);
  return match && match[1] !== "upcoming" ? (match[1] ?? null) : null;
}

/** Resource type of a permanent legal/support URL, or null for other pages. */
export function resourceKind(
  urlPath: string,
): { type: "privacy" | "terms" | "support" | "delete-account"; scope: "site" | "game" } | null {
  const site = /^\/(privacy|terms|support)$/.exec(urlPath);
  if (site) return { type: site[1] as "privacy" | "terms" | "support", scope: "site" };
  const game = /^\/games\/[a-z0-9-]+\/(privacy|terms|support|delete-account)$/.exec(urlPath);
  if (game) return { type: game[1] as "privacy" | "terms" | "support" | "delete-account", scope: "game" };
  return null;
}

/** Final destination of a redirect chain (null on loops). */
export function followRedirects(source: string, redirects: readonly RedirectDefinition[]): string | null {
  const bySource = new Map(redirects.map((r) => [r.source, r.destination]));
  const seen = new Set<string>();
  let current = source;
  while (bySource.has(current)) {
    if (seen.has(current)) return null;
    seen.add(current);
    current = bySource.get(current) ?? current;
  }
  return current;
}

export const TEMPLATE_MARKER = "REPLACE:";

function findTemplateMarkers(value: unknown, at = ""): string[] {
  if (typeof value === "string") return value.includes(TEMPLATE_MARKER) ? [at || "value"] : [];
  if (Array.isArray(value)) return value.flatMap((item, i) => findTemplateMarkers(item, `${at}[${i}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) =>
      findTemplateMarkers(item, at ? `${at}.${key}` : key),
    );
  }
  return [];
}
