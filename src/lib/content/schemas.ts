/**
 * File-format schemas for everything under `content/` (Zod 4).
 *
 * These describe what an editor writes. They are strict: unknown keys are
 * rejected, so typos ("sumbit", "canonical") are reported instead of being
 * silently ignored. The loader maps parsed files onto the domain types in
 * `src/types/content.ts`.
 *
 * Fields required only for publication (e.g. a short description) are
 * optional here so drafts can be legitimately incomplete; the loader reports
 * them as publication-blocking once the item is public.
 */
import { z } from "zod";
import { isValidGameSlug } from "@/lib/config/reserved-slugs";
import { fixHint } from "@/lib/content/issues";
import { checkHref, checkStoreUrl, isPrivateTestingUrl, isValidEmail } from "@/lib/content/url-rules";

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const text = (max: number) => z.string().trim().min(1, { error: "Must not be empty." }).max(max);

const optionalText = (max: number) => z.string().trim().max(max).optional();

export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'Use the date format YYYY-MM-DD, e.g. "2027-01-15".' })
  .refine(
    (value) => {
      const date = new Date(`${value}T00:00:00Z`);
      return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
    },
    { error: "Not a real calendar date." },
  );

export const identifier = z
  .string()
  .regex(SLUG_PATTERN, { error: 'Use lowercase letters, digits and single hyphens, e.g. "blockmates".' })
  .min(2)
  .max(60);

export const gameSlug = identifier.refine(isValidGameSlug, {
  error: 'This slug is reserved for site routes (e.g. "upcoming", "admin"). Choose another.',
});

const linkHref = z.string().superRefine((value, ctx) => {
  const check = checkHref(value);
  if (!check.ok) ctx.addIssue({ code: "custom", message: fixHint(check.reason, check.fix) });
  else if (check.kind === "mailto") {
    ctx.addIssue({
      code: "custom",
      message: fixHint(
        "Email links are not allowed here.",
        "Publish addresses through content/company/contact.json.",
      ),
    });
  }
});

export const linkItem = z.strictObject({ label: text(60), href: linkHref });

const httpsUrl = z.string().superRefine((value, ctx) => {
  const check = checkHref(value);
  if (!check.ok || check.kind !== "https") {
    ctx.addIssue({
      code: "custom",
      message: fixHint("Must be a full public URL.", 'Start the URL with "https://".'),
    });
  }
});

/** Static media path: /games/<slug>/… or /brand/…, raster formats only. */
const mediaPath = z
  .string()
  .regex(
    /^\/(?:games\/[a-z0-9-]+|brand)\/(?:[a-z0-9][a-z0-9._-]*\/)*[a-z0-9][a-z0-9._-]*\.(?:png|jpe?g|webp|avif)$/,
    {
      error:
        'Use a lowercase path under public/, e.g. "/games/blockmates/screenshots/01.png" (png, jpg, webp or avif).',
    },
  )
  .refine((value) => !value.includes(".."), { error: 'Paths may not contain "..".' });

export const mediaAsset = z.strictObject({
  src: mediaPath,
  width: z.int().min(16).max(8192),
  height: z.int().min(16).max(8192),
  alt: text(250),
});

/**
 * Optional "$schema" key so editors (VS Code, Visual Studio, Rider) offer
 * completion and inline validation. Ignored by the website.
 */
export const schemaRef = z
  .string()
  .regex(/^(?:\.\.\/)+schemas\/content\/[a-z-]+\.schema\.json$/, {
    error: 'Use the relative path to the generated schema, e.g. "../../schemas/content/game.schema.json".',
  })
  .optional()
  .meta({ description: "Editor hint: path to the generated JSON Schema. Not used by the website." });

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export const siteSettingsFile = z.strictObject({
  $schema: schemaRef,
  company: z.strictObject({
    copyrightHolder: text(80),
    socialLinks: z.array(linkItem).max(10),
    legalLines: z.array(text(200)).max(6),
    description: optionalText(240).meta({ description: "Short studio description shown in the footer." }),
  }),
  seo: z.strictObject({
    defaultDescription: text(200),
    defaultSocialImage: mediaAsset.nullable(),
  }),
});

const navigationGroup = z.strictObject({
  label: text(40),
  href: linkHref,
  children: z.array(linkItem).min(1).max(10),
});

export const navigationFile = z.strictObject({
  $schema: schemaRef,
  main: z
    .array(z.union([navigationGroup, linkItem]))
    .min(1)
    .max(8),
  footer: z.array(linkItem).max(12),
});

export const featuresFile = z.strictObject({
  $schema: schemaRef,
  homeFeaturedGames: z.boolean().meta({ description: "Featured game(s) section on the homepage." }),
  homeUpcomingGames: z.boolean().meta({ description: "Upcoming games section on the homepage." }),
  gameScreenshots: z.boolean().meta({ description: "Screenshot sections on game pages." }),
  gameFaq: z.boolean().meta({ description: "FAQ sections on game pages." }),
  footerSocialLinks: z.boolean().meta({ description: "Social links column in the footer." }),
});

export const permanentRoutesFile = z.strictObject({
  $schema: schemaRef,
  routes: z.array(
    z.strictObject({
      path: z
        .string()
        .regex(/^\/[a-z0-9/-]*$/, { error: 'Use a lowercase path such as "/games/blockmates/privacy".' }),
      reason: text(200),
      gameId: identifier.optional().meta({
        description:
          "internalId of the game this legal/support URL belongs to. Required for /games/<slug>/{privacy,terms,support,delete-account}; a redirect must keep the same game.",
      }),
    }),
  ),
});

// ---------------------------------------------------------------------------
// Company content
// ---------------------------------------------------------------------------

export const homeFile = z.strictObject({
  $schema: schemaRef,
  hero: z.strictObject({
    eyebrow: text(60),
    intro: text(400),
    primaryAction: linkItem,
    secondaryAction: linkItem.optional(),
  }),
  about: z.strictObject({
    eyebrow: text(60),
    title: text(120),
    body: z.array(text(600)).min(1).max(6),
    nameMeaning: z.array(z.strictObject({ term: text(30), meaning: text(120) })).max(4),
    link: linkItem.optional(),
  }),
});

const portfolioSection = z.strictObject({ title: text(80), description: optionalText(300) });

export const portfolioFile = z.strictObject({
  $schema: schemaRef,
  games: z.strictObject({
    eyebrow: optionalText(40),
    title: text(80),
    intro: text(400),
    available: portfolioSection.meta({ description: "Games with an active store listing." }),
    upcoming: portfolioSection.meta({ description: "Published pre-release games." }),
    catalogue: portfolioSection.meta({
      description: "Released games without a store listing, and discontinued games. Hidden when empty.",
    }),
    empty: text(300).meta({ description: "Shown only when no game is listed at all." }),
  }),
  upcoming: z.strictObject({
    eyebrow: optionalText(40),
    title: text(80),
    intro: text(400),
    empty: text(300),
    emptyLink: linkItem,
  }),
});

const pageStatus = z.enum(["placeholder", "pending-approval", "published"]).meta({
  description:
    "placeholder: reserved URL, no content yet. pending-approval: complete proposed content awaiting owner approval (never indexed). published: owner-approved.",
});

export const contactFile = z.strictObject({
  $schema: schemaRef,
  title: text(80),
  status: pageStatus,
  plannedMilestone: optionalText(20),
  eyebrow: optionalText(40),
  intro: text(600),
  supportPrompt: z
    .strictObject({ title: text(80), body: text(300), link: linkItem })
    .optional()
    .meta({ description: "Pointer to game support, shown whatever the mailbox state." }),
  addresses: z.array(
    z.strictObject({
      purpose: z.enum(["general", "support", "privacy", "business", "press"]),
      label: text(60),
      email: z.string().refine(isValidEmail, { error: "Not a valid email address." }),
      /** Only set true after the mailbox exists and a test message was received. */
      verified: z.boolean(),
    }),
  ),
});

export const companyPageFrontmatter = z.strictObject({
  title: text(80),
  description: optionalText(200),
  status: pageStatus,
  plannedMilestone: optionalText(20),
  eyebrow: optionalText(40),
  lead: optionalText(400),
});

// ---------------------------------------------------------------------------
// Legal and support documents
// ---------------------------------------------------------------------------

export const DOCUMENT_FILES = {
  "privacy.md": "privacy-policy",
  "terms.md": "terms-of-use",
  "support.md": "support",
  "delete-account.md": "account-deletion",
} as const;

const documentType = z.enum(["privacy-policy", "terms-of-use", "support", "account-deletion"]);

const documentBase = {
  type: documentType,
  /** "site" or the game's internalId. */
  appliesTo: z.string().min(1),
  title: text(120),
  plannedMilestone: optionalText(20),
};

export const documentFrontmatter = z.discriminatedUnion("status", [
  z.strictObject({ ...documentBase, status: z.literal("placeholder") }),
  z.strictObject({ ...documentBase, status: z.literal("draft") }),
  z.strictObject({
    ...documentBase,
    status: z.literal("approved"),
    effectiveDate: isoDate,
    lastUpdated: isoDate,
    version: text(20),
  }),
]);

export type DocumentFrontmatter = z.infer<typeof documentFrontmatter>;

// ---------------------------------------------------------------------------
// Games
// ---------------------------------------------------------------------------

const platformId = z.enum(["android", "ios", "windows", "steam", "web", "other"]);

const gamePlatform = z
  .strictObject({
    platform: platformId.meta({ description: "Platform identifier." }),
    status: z.enum(["hidden", "coming-soon", "testing", "live", "removed"]).meta({
      description:
        'hidden: never shown (unannounced). coming-soon / testing: shown as status only, no store link. live: public listing (needs storeUrl). removed: shown as "No longer available".',
    }),
    storeUrl: httpsUrl.optional().meta({
      description: "Official public store listing URL. Only for live platforms; never a testing link.",
    }),
    storeUrlConfirmed: z.boolean().default(false).meta({
      description:
        "Set to true only after you opened storeUrl and confirmed it is the public listing under the ZillNeuron account. Validation never contacts the store.",
    }),
    showBadge: z
      .boolean()
      .default(false)
      .meta({ description: "Use official store badge artwork (W06). Live platforms only." }),
    releaseNote: optionalText(120).meta({
      description: 'Optional public note, e.g. "Planned for 2027". No links or email addresses.',
    }),
  })
  .superRefine((p, ctx) => {
    if (p.storeUrl !== undefined) {
      if (p.status !== "live") {
        ctx.addIssue({
          code: "custom",
          path: ["storeUrl"],
          message: fixHint(
            'Store URLs are only allowed when status is "live".',
            'Remove storeUrl until the public store listing exists, then set status to "live".',
          ),
        });
      }
      if (isPrivateTestingUrl(p.storeUrl)) {
        ctx.addIssue({
          code: "custom",
          path: ["storeUrl"],
          message: fixHint(
            "This is a private testing link (Play testing, TestFlight, Firebase App Distribution).",
            "Remove it. Testing links must never be published; share them with testers privately.",
          ),
        });
      } else {
        const store = checkStoreUrl(p.platform, p.storeUrl);
        if (!store.ok)
          ctx.addIssue({ code: "custom", path: ["storeUrl"], message: fixHint(store.reason, store.fix) });
      }
    } else if (p.status === "live") {
      ctx.addIssue({
        code: "custom",
        path: ["storeUrl"],
        message: fixHint(
          'A "live" platform needs its public store URL.',
          "Add storeUrl, or use another status until the listing is public.",
        ),
      });
    }
    if (p.storeUrlConfirmed && p.storeUrl === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["storeUrlConfirmed"],
        message: fixHint(
          "storeUrlConfirmed is set but there is no storeUrl.",
          "Set storeUrlConfirmed to false.",
        ),
      });
    }
    if (p.showBadge && p.status !== "live") {
      ctx.addIssue({
        code: "custom",
        path: ["showBadge"],
        message: fixHint("Store badges are shown only for live platforms.", "Set showBadge to false."),
      });
    }
    if (p.releaseNote && /https?:|www\.|@|\.(?:com|net|org|io|app|dev)\b/i.test(p.releaseNote)) {
      ctx.addIssue({
        code: "custom",
        path: ["releaseNote"],
        message: fixHint(
          "Release notes may not contain links or email addresses (this keeps testing links out of public text).",
          'Use plain text such as "Planned for 2027".',
        ),
      });
    }
  });

const sectionId = z.enum(["description", "gameplay", "features", "screenshots", "faq"]);

export const gameFile = z
  .strictObject({
    $schema: schemaRef,
    internalId: identifier.meta({
      description: "Permanent identifier. Never change it, even when the slug changes.",
    }),
    slug: gameSlug.meta({
      description:
        "Public URL name (/games/<slug>). Must equal the folder name. Renaming a public slug needs redirects.",
    }),
    title: text(80).meta({ description: 'Full public title, e.g. "Blockmates: Logic Puzzle".' }),
    shortName: text(40).meta({ description: 'Short name used in links and labels, e.g. "Blockmates".' }),
    subtitle: optionalText(120),
    category: optionalText(60),
    genres: z.array(text(40)).max(8).default([]),
    shortDescription: z
      .string()
      .trim()
      .max(300)
      .default("")
      .meta({ description: "One or two sentences. Required before publishing." }),
    gameplay: z
      .string()
      .trim()
      .max(2000)
      .default("")
      .meta({ description: '"How it plays" text. Required when the gameplay section is shown.' }),
    gameplayTitle: optionalText(60).meta({
      description:
        'Heading of the gameplay section, e.g. "One move. Every block." Defaults to "How it plays".',
    }),
    developer: text(80).meta({ description: "Developer name as it should appear publicly." }),
    publisher: text(80).meta({ description: "Publisher name as it should appear publicly." }),
    lifecycle: z
      .enum(["in-development", "coming-soon", "alpha", "beta", "released", "discontinued"])
      .meta({ description: "Product stage. Independent of publication. See docs/game-publishing.md." }),
    publication: z.enum(["draft", "published", "unpublished"]).meta({
      description:
        "draft: never public. published: public page and listings. unpublished: page withdrawn, legal/support URLs stay.",
    }),
    archived: z
      .boolean()
      .default(false)
      .meta({ description: "true: the page stays reachable but leaves all listings." }),
    featured: z.boolean().default(false).meta({
      description: "Promote on the homepage (published, non-archived, non-discontinued games only).",
    }),
    displayOrder: z
      .int()
      .min(0)
      .max(10_000)
      .meta({ description: "Sort order in every list (lower first; ties sorted by title)." }),
    releaseDate: isoDate.optional().meta({ description: "YYYY-MM-DD. Only once officially announced." }),
    features: z
      .array(z.strictObject({ title: text(60), description: text(300) }))
      .max(12)
      .default([]),
    faq: z
      .array(z.strictObject({ question: text(200), answer: text(1000) }))
      .max(30)
      .default([]),
    media: z.strictObject({
      icon: mediaAsset.nullable().default(null).meta({
        description:
          "Square app icon (e.g. 512 × 512). Shown in the game hero, game cards and the support hub.",
      }),
      logo: mediaAsset.nullable().default(null).meta({
        description:
          "Transparent logo mark or symbol. Shown beside the gameplay section; the page heading always stays text.",
      }),
      hero: mediaAsset.nullable().default(null).meta({
        description: "Hero key art (portrait or landscape). Its own aspect ratio is kept; never cropped.",
      }),
      promo: mediaAsset.nullable().default(null).meta({
        description: "Promotional artwork for the homepage spotlight and game cards (e.g. 1600 × 1200, 4:3).",
      }),
      socialImage: mediaAsset.nullable().default(null).meta({
        description: "Social sharing image for this game page (1200 × 630).",
      }),
      screenshots: z
        .array(mediaAsset.extend({ order: z.int().min(1).max(99) }))
        .max(12)
        .default([]),
      placeholderScreenshotCount: z.int().min(0).max(8).default(0).meta({
        description:
          "Labelled empty frames shown while no approved screenshots exist. Set 0 once screenshots are added.",
      }),
      trailer: z
        .strictObject({
          provider: z.literal("youtube"),
          videoId: z
            .string()
            .regex(/^[A-Za-z0-9_-]{11}$/, { error: "Use the 11-character YouTube video id only." }),
          title: text(120),
        })
        .nullable()
        .default(null),
    }),
    platforms: z.array(gamePlatform).max(6),
    appearance: z.strictObject({
      themePreset: z
        .enum(["corporate-dark", "blockmates-paper-light"])
        .meta({ description: "Approved visual preset. Custom colors, CSS or HTML are not possible." }),
      sections: z
        .array(sectionId)
        .max(5)
        .meta({ description: "Visible page sections in order. Support & legal links are always shown." }),
    }),
    accountDeletionApplicable: z.boolean().meta({
      description:
        "true if players can have accounts; requires delete-account.md and keeps /games/<slug>/delete-account.",
    }),
    seo: z
      .strictObject({
        title: optionalText(70),
        description: optionalText(200),
        socialImage: mediaAsset.optional(),
      })
      .default({}),
  })
  .superRefine((game, ctx) => {
    const platforms = game.platforms.map((p) => p.platform);
    platforms.forEach((platform, index) => {
      if (platforms.indexOf(platform) !== index) {
        ctx.addIssue({
          code: "custom",
          path: ["platforms", index, "platform"],
          message: fixHint(`"${platform}" is listed twice.`, "Keep one entry per platform."),
        });
      }
    });
    game.appearance.sections.forEach((section, index) => {
      if (game.appearance.sections.indexOf(section) !== index) {
        ctx.addIssue({
          code: "custom",
          path: ["appearance", "sections", index],
          message: fixHint(`"${section}" is listed twice.`, "List each section once."),
        });
      }
    });
    const orders = game.media.screenshots.map((s) => s.order);
    orders.forEach((order, index) => {
      if (orders.indexOf(order) !== index) {
        ctx.addIssue({
          code: "custom",
          path: ["media", "screenshots", index, "order"],
          message: fixHint(
            `Screenshot order ${order} is used twice.`,
            "Give every screenshot a unique order number.",
          ),
        });
      }
    });
  });

export type GameFile = z.infer<typeof gameFile>;
