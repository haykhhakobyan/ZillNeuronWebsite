/**
 * Isolated content fixtures for tests.
 *
 * Builds a complete, valid content/ + public/ tree in a temporary directory,
 * using clearly fictional TEST games ("test-published", "test-draft"). These
 * never touch the real content/ folder and are never built into the site.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadContent, type LoadResult } from "@/lib/content/load";

export type Json = Record<string, unknown>;

export function baseGame(slug: string, overrides: Json = {}): Json {
  return {
    internalId: slug,
    slug,
    title: `Test Game ${slug}`,
    shortName: `Test ${slug}`,
    subtitle: "A fixture game used only by tests",
    category: "Test category",
    genres: ["Puzzle"],
    shortDescription: `Short description of the fixture game ${slug}.`,
    gameplay: `Gameplay text of the fixture game ${slug}.`,
    developer: "ZillNeuron",
    publisher: "ZillNeuron",
    lifecycle: "in-development",
    publication: "published",
    archived: false,
    featured: false,
    displayOrder: 1,
    features: [{ title: "Feature one", description: "Fixture feature description." }],
    faq: [],
    media: { screenshots: [], placeholderScreenshotCount: 0 },
    platforms: [{ platform: "android", status: "coming-soon" }],
    appearance: { themePreset: "corporate-dark", sections: ["gameplay", "features"] },
    accountDeletionApplicable: false,
    seo: {},
    ...overrides,
  };
}

export function document(
  type: string,
  appliesTo: string,
  status = "placeholder",
  body = "",
  extra = "",
): string {
  const approved =
    status === "approved" ? "effectiveDate: 2026-01-01\nlastUpdated: 2026-01-01\nversion: '1.0'\n" : "";
  return `---\ntype: ${type}\nappliesTo: ${appliesTo}\ntitle: ${type} title\nstatus: ${status}\nplannedMilestone: W07\n${approved}${extra}---\n${body}`;
}

export function gameDocuments(slug: string, deletion = false): Record<string, string> {
  return {
    "privacy.md": document("privacy-policy", slug),
    "terms.md": document("terms-of-use", slug),
    "support.md": document("support", slug),
    ...(deletion ? { "delete-account.md": document("account-deletion", slug) } : {}),
  };
}

export interface Fixture {
  root: string;
  contentDir: string;
  publicDir: string;
  write(relativeToRoot: string, data: string | Json): void;
  remove(relativeToRoot: string): void;
  readJson(relativeToRoot: string): Json;
  load(): LoadResult;
  cleanup(): void;
}

export function createFixture(): Fixture {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "zn-content-"));
  const contentDir = path.join(root, "content");
  const publicDir = path.join(root, "public");
  const write = (relative: string, data: string | Json) => {
    const file = path.join(root, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, typeof data === "string" ? data : JSON.stringify(data, null, 2));
  };

  write("content/settings/site.json", {
    company: { copyrightHolder: "ZillNeuron", socialLinks: [], legalLines: [] },
    seo: { defaultDescription: "Fixture description.", defaultSocialImage: null },
  });
  write("content/settings/navigation.json", {
    main: [
      { label: "Home", href: "/" },
      { label: "Games", href: "/games", children: [{ label: "All", href: "/games" }] },
    ],
    footer: [{ label: "About", href: "/about" }],
  });
  write("content/settings/features.json", {
    homeFeaturedGames: true,
    homeUpcomingGames: true,
    gameScreenshots: true,
    gameFaq: true,
    footerSocialLinks: true,
  });
  write("content/settings/redirects.json", { redirects: [] });
  write("content/settings/permanent-routes.json", {
    routes: [
      { path: "/privacy", reason: "test" },
      { path: "/games/test-published/privacy", reason: "store listing", gameId: "test-published" },
    ],
  });
  write("content/company/portfolio.json", {
    games: {
      title: "Games",
      intro: "Fixture portfolio intro.",
      available: { title: "Available now" },
      upcoming: { title: "Upcoming" },
      catalogue: { title: "Other released games" },
      empty: "No games yet.",
    },
    upcoming: {
      title: "Upcoming Games",
      intro: "Fixture upcoming intro.",
      empty: "None.",
      emptyLink: { label: "All games", href: "/games" },
    },
  });
  write("content/company/home.json", {
    hero: {
      eyebrow: "Eyebrow",
      intro: "Intro",
      primaryAction: { label: "Games", href: "/games" },
    },
    about: {
      eyebrow: "About",
      title: "Title",
      body: ["Body"],
      nameMeaning: [],
      link: { label: "More", href: "/about" },
    },
  });
  write("content/company/contact.json", {
    title: "Contact",
    status: "placeholder",
    intro: "Intro",
    addresses: [
      { purpose: "general", label: "General", email: "hello@zillneuron.com", verified: true },
      { purpose: "press", label: "Press", email: "unverified-press@zillneuron.com", verified: false },
    ],
  });
  write("content/company/about.md", "---\ntitle: About\nstatus: placeholder\n---\nAbout **text**.\n");
  write("content/company/support.md", "---\ntitle: Support\nstatus: placeholder\n---\n");
  write("content/company/privacy.md", document("privacy-policy", "site"));
  write("content/company/terms.md", document("terms-of-use", "site"));

  write(
    "content/games/test-published/game.json",
    baseGame("test-published", { featured: true, accountDeletionApplicable: true }),
  );
  for (const [name, text] of Object.entries(gameDocuments("test-published", true))) {
    write(`content/games/test-published/${name}`, text);
  }
  write(
    "content/games/test-draft/game.json",
    baseGame("test-draft", { publication: "draft", displayOrder: 2, title: "Secret Draft Title" }),
  );
  for (const [name, text] of Object.entries(gameDocuments("test-draft")))
    write(`content/games/test-draft/${name}`, text);
  write(
    "content/games/test-draft/privacy.md",
    document(
      "privacy-policy",
      "test-draft",
      "draft",
      "Confidential draft privacy wording that must never ship.\n",
    ),
  );
  fs.mkdirSync(publicDir, { recursive: true });

  return {
    root,
    contentDir,
    publicDir,
    write,
    remove: (relative) => fs.rmSync(path.join(root, relative), { recursive: true, force: true }),
    readJson: (relative) => JSON.parse(fs.readFileSync(path.join(root, relative), "utf8")) as Json,
    load: () => loadContent({ contentDir, publicDir, projectRoot: root }),
    cleanup: () => fs.rmSync(root, { recursive: true, force: true }),
  };
}

/** Compact "severity file field: message" lines for assertions. */
export function issueLines(result: LoadResult): string[] {
  return result.issues.map((i) => `${i.severity} ${i.file} ${i.field ?? ""}: ${i.message}`);
}

export function failing(result: LoadResult) {
  return result.issues.filter((i) => i.severity === "error" || i.severity === "publication-error");
}
