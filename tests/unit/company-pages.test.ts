/**
 * W05 company pages: content sources, honest operational states, page approval
 * states and the support directory.
 */
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { staticRoutes } from "@/lib/config/routes";
import { siteConfig } from "@/lib/config/site";
import { loadContent } from "@/lib/content/load";
import { createPublicContentAccess } from "@/lib/content/public-access";
import { checkReleaseReadiness } from "@/lib/content/release";
import { getContent } from "@/lib/data/content";
import {
  getCompanyPage,
  getContactInformation,
  getHomepageContent,
  getPortfolioContent,
  getSiteSettings,
} from "@/lib/data/site";
import type { ContentRepository } from "@/lib/content/load";
import {
  baseGame,
  createFixture,
  document,
  failing,
  gameDocuments,
  type Fixture,
} from "../support/content-fixture";

/** Claims the website must not make without verified facts (W05 §17, §27, §33). */
const UNSUPPORTED_CLAIMS =
  /award|million|thousands of players|world-leading|industry-leading|revolutionary|trusted by|founded in|employees|\bLLC\b|\bInc\.|registered company|download now|best-selling/i;

describe("real company content (content/)", () => {
  it("keeps the approved slogan in code, not in editable content", () => {
    const home = getHomepageContent();
    expect(JSON.stringify(home)).not.toContain(siteConfig.slogan);
    expect(siteConfig.slogan).toBe("Built to Play. Designed to Think.");
    expect(siteConfig.name).toBe("ZillNeuron");
  });

  it("has a homepage with clear actions to the games portfolio and the About page", () => {
    const home = getHomepageContent();
    expect(home.hero.primaryAction).toEqual({ label: "Explore Our Games", href: "/games" });
    expect(home.hero.secondaryAction).toEqual({ label: "About Us", href: "/about" });
    expect(home.about.nameMeaning.map((m) => m.term)).toEqual(["Zill", "Neuron"]);
    expect(home.about.nameMeaning[0]?.meaning).toMatch(/strength/i);
  });

  it("keeps the homepage lean: no genre row, closing section or featured-games intro (W05 final)", () => {
    const home = getHomepageContent() as unknown as Record<string, unknown> & {
      hero: Record<string, unknown>;
    };
    expect(
      Object.keys(home)
        .filter((k) => k !== "$schema")
        .sort(),
    ).toEqual(["about", "hero"]);
    expect(Object.keys(home.hero).sort()).toEqual(["eyebrow", "intro", "primaryAction", "secondaryAction"]);
  });

  it("rejects the removed homepage fields so stale content cannot linger", () => {
    const fx2 = createFixture();
    try {
      const home = fx2.readJson("content/company/home.json") as { hero: Record<string, unknown> };
      fx2.write("content/company/home.json", { ...home, hero: { ...home.hero, genres: ["Puzzle"] } });
      expect(failing(fx2.load()).length).toBeGreaterThan(0);
      fx2.write("content/company/home.json", { ...home, closing: { title: "x", links: [] } });
      expect(failing(fx2.load()).length).toBeGreaterThan(0);
    } finally {
      fx2.cleanup();
    }
  });

  it("presents the studio as multi-genre on the About page, not as a puzzle-only developer", () => {
    expect(getCompanyPage("about").body?.source).toMatch(/## Across genres/);
    expect(getCompanyPage("about").body?.source).toMatch(/board|strategy/i);
  });

  it("names the catalogue section More Games and describes released and discontinued games", () => {
    const catalogue = getPortfolioContent().games.catalogue;
    expect(catalogue.title).toBe("More Games");
    expect(catalogue.description).toMatch(/released/i);
    expect(catalogue.description).toMatch(/discontinued/i);
  });

  it("makes no unsupported company claims anywhere in the company pages", () => {
    const corpus = [
      JSON.stringify(getHomepageContent()),
      JSON.stringify(getPortfolioContent()),
      JSON.stringify(getContactInformation()),
      JSON.stringify(getSiteSettings().company),
      getCompanyPage("about").body?.source ?? "",
      getCompanyPage("about").lead ?? "",
      getCompanyPage("support").body?.source ?? "",
    ].join("\n");
    expect(corpus).not.toMatch(UNSUPPORTED_CLAIMS);
    expect(getSiteSettings().company.legalLines).toEqual([]);
  });

  it("has a complete About page structure, awaiting owner approval", () => {
    const about = getCompanyPage("about");
    expect(about.status).toBe("pending-approval");
    expect(about.lead).toBeTruthy();
    for (const heading of ["Our name", "Our philosophy", "Our approach", "Our games"]) {
      expect(about.body?.source).toContain(`## ${heading}`);
    }
    expect(about.body?.source).toContain("](/games)");
  });

  it("marks the new public pages as implemented but not owner-approved", () => {
    for (const path of ["/", "/games", "/games/upcoming"]) {
      expect(staticRoutes.find((r) => r.path === path)?.readiness).toBe("pending-approval");
    }
    expect(getCompanyPage("support").status).toBe("pending-approval");
    expect(getContactInformation().status).toBe("pending-approval");
  });

  it("shows no contact address until the business mailbox is verified (W09)", () => {
    expect(getContactInformation().addresses).toEqual([]);
  });

  it("lists Blockmates in the support hub with all four resources still in preparation", () => {
    const directory = getContent().supportDirectory();
    const blockmates = directory.find((g) => g.slug === "blockmates");
    expect(blockmates?.resources.map((r) => r.sub)).toEqual([
      "support",
      "privacy",
      "terms",
      "delete-account",
    ]);
    expect(blockmates?.resources.every((r) => !r.approved)).toBe(true);
    expect(blockmates?.hasGamePage).toBe(true);
  });

  it("keeps the release-blocker count honest (24 after W06)", () => {
    // W05: 22. W06: the Blockmates icon, key art and screenshot blockers are resolved (−3);
    // the game template moves from prototype to pending owner approval (still 1); the five
    // optional media files supplied but not used on a page are reported as unreferenced (+5).
    const result = getContentLoadResult();
    const blockers = checkReleaseReadiness(result, { fixture: null });
    expect(blockers).toHaveLength(24);
    const codes = blockers.map((b) => b.code);
    expect(codes.filter((c) => c === "page-pending-approval")).toHaveLength(6); // 3 routes + game template + about + support
    expect(codes.filter((c) => c === "public-unreferenced")).toHaveLength(5);
    expect(codes).toContain("contact-not-operational");
    expect(codes).not.toContain("missing-brand-asset");
    expect(codes).not.toContain("missing-social-image");
    expect(codes).not.toContain("missing-game-media");
    expect(codes).not.toContain("prototype-route");
    expect(codes).not.toContain("placeholder-page");
  });
});

// The real content load result (with issues), for the release check.
function getContentLoadResult() {
  const root = process.cwd();
  return loadContent({
    contentDir: path.join(root, "content"),
    publicDir: path.join(root, "public"),
    projectRoot: root,
  });
}

let fx: Fixture;
beforeEach(() => {
  fx = createFixture();
});
afterEach(() => fx.cleanup());

const repo = () => {
  const result = fx.load();
  expect(failing(result)).toEqual([]);
  return result.repository as ContentRepository;
};

describe("company page states (fixture)", () => {
  it("accepts pending-approval pages and keeps them out of the sitemap", () => {
    fx.write(
      "content/company/about.md",
      "---\ntitle: About\nstatus: pending-approval\neyebrow: About us\nlead: Lead text.\n---\n## Our name\nText.\n",
    );
    const repository = repo();
    expect(repository.pages.about).toMatchObject({
      status: "pending-approval",
      eyebrow: "About us",
      lead: "Lead text.",
    });
    const sitemap = createPublicContentAccess(repository)
      .sitemapEntries()
      .map((e) => e.path);
    expect(sitemap).not.toContain("/about");
  });

  it("requires a body once a page leaves the placeholder state", () => {
    fx.write("content/company/support.md", "---\ntitle: Support\nstatus: pending-approval\n---\n");
    expect(failing(fx.load())).toContainEqual(
      expect.objectContaining({
        severity: "publication-error",
        file: "content/company/support.md",
        field: "body",
      }),
    );
  });

  it("rejects unknown page states", () => {
    fx.write("content/company/about.md", "---\ntitle: About\nstatus: approved\n---\nText.\n");
    expect(failing(fx.load()).length).toBeGreaterThan(0);
  });

  it("reports pending approval and the missing mailbox as release blockers, not as placeholders", () => {
    fx.write("content/company/about.md", "---\ntitle: About\nstatus: pending-approval\n---\nText.\n");
    fx.write("content/company/contact.json", {
      title: "Contact",
      status: "pending-approval",
      intro: "Intro",
      addresses: [],
    });
    const blockers = checkReleaseReadiness(fx.load(), { fixture: null });
    const about = blockers.find((b) => b.entity === "page:about");
    expect(about?.code).toBe("page-pending-approval");
    const contact = blockers.find((b) => b.entity === "page:contact");
    expect(contact?.code).toBe("contact-not-operational");
    expect(contact?.message).toMatch(/awaiting owner approval.*no verified business address/);
  });

  it("validates links in the homepage, the portfolio and the contact support prompt", () => {
    const home = fx.readJson("content/company/home.json") as { hero: Record<string, unknown> };
    fx.write("content/company/home.json", {
      ...home,
      hero: { ...home.hero, secondaryAction: { label: "Nowhere", href: "/nowhere" } },
    });
    fx.write("content/company/contact.json", {
      title: "Contact",
      status: "placeholder",
      intro: "Intro",
      supportPrompt: { title: "Help", body: "Body", link: { label: "Help", href: "/help-centre" } },
      addresses: [],
    });
    const messages = failing(fx.load())
      .map((i) => i.message)
      .join("\n");
    expect(messages).toMatch(/"\/nowhere" does not point to a public page/);
    expect(messages).toMatch(/"\/help-centre" does not point to a public page/);
  });

  it("never lets the contact support prompt link to an email address", () => {
    fx.write("content/company/contact.json", {
      title: "Contact",
      status: "placeholder",
      intro: "Intro",
      supportPrompt: {
        title: "Help",
        body: "Body",
        link: { label: "Mail", href: "mailto:x@zillneuron.com" },
      },
      addresses: [],
    });
    expect(
      failing(fx.load())
        .map((i) => i.message)
        .join("\n"),
    ).toMatch(/Email links are not allowed here/);
  });
});

describe("support directory", () => {
  it("includes games that are no longer promoted but still need support, and never drafts", () => {
    for (const [slug, overrides] of [
      ["unpublished-game", { publication: "unpublished" }],
      ["archived-game", { archived: true }],
      ["discontinued-game", { lifecycle: "discontinued" }],
    ] as const) {
      fx.write(`content/games/${slug}/game.json`, baseGame(slug, { displayOrder: 3, ...overrides }));
      for (const [name, text] of Object.entries(gameDocuments(slug)))
        fx.write(`content/games/${slug}/${name}`, text);
    }
    const directory = createPublicContentAccess(repo()).supportDirectory();
    const slugs = directory.map((g) => g.slug);
    expect(slugs).toEqual(
      expect.arrayContaining(["test-published", "unpublished-game", "archived-game", "discontinued-game"]),
    );
    expect(slugs).not.toContain("test-draft");
    expect(directory.find((g) => g.slug === "unpublished-game")?.hasGamePage).toBe(false);
    expect(directory.find((g) => g.slug === "archived-game")?.hasGamePage).toBe(true);
  });

  it("marks approved resources as ready and placeholders as in preparation", () => {
    fx.write(
      "content/games/test-published/support.md",
      document(
        "support",
        "test-published",
        "approved",
        "Write to [support](mailto:support@zillneuron.com).\n",
      ),
    );
    const entry = createPublicContentAccess(repo())
      .supportDirectory()
      .find((g) => g.slug === "test-published");
    expect(entry?.resources.find((r) => r.sub === "support")?.approved).toBe(true);
    expect(entry?.resources.find((r) => r.sub === "privacy")?.approved).toBe(false);
  });

  it("never names a draft (unannounced) game, even when its approved document is served by URL", () => {
    fx.write(
      "content/games/test-draft/privacy.md",
      document("privacy-policy", "test-draft", "approved", "Approved privacy text.\n"),
    );
    const content = createPublicContentAccess(repo());
    expect(content.gameDocument("test-draft", "privacy-policy")?.status).toBe("approved");
    expect(content.supportDirectory().map((g) => g.slug)).not.toContain("test-draft");
    expect(JSON.stringify(content.supportDirectory())).not.toContain("Secret Draft Title");
  });
});
