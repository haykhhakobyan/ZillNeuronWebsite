import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/blocks/PlaceholderPage";
import { Markdown } from "@/components/content/Markdown";
import { ReadingLayout } from "@/components/layout/ReadingLayout";
import { TextLink } from "@/components/ui/TextLink";
import { gamePath } from "@/lib/config/routes";
import { getListedGames, getResourceGameSlugs } from "@/lib/data/games";
import { getCompanyPage } from "@/lib/data/site";
import { buildPageMetadata } from "@/lib/utilities/metadata";

/** Content: content/company/support.md. Per-game support links are generated. */
export function generateMetadata(): Metadata {
  const page = getCompanyPage("support");
  return buildPageMetadata({
    title: "Support",
    description: page.description,
    path: "/support",
    indexable: page.status === "published",
  });
}

export default async function SupportPage() {
  const page = getCompanyPage("support");
  const [games, withSupport] = await Promise.all([getListedGames(), getResourceGameSlugs("support")]);
  const supported = games.filter((game) => withSupport.includes(game.slug));

  const content = (
    <>
      {page.body ? <Markdown content={page.body} /> : null}
      {supported.length > 0 ? (
        <section aria-labelledby="game-support-heading">
          <h2 id="game-support-heading" className="text-h3 text-text">
            Game support pages
          </h2>
          <ul className="mt-4 space-y-2">
            {supported.map((game) => (
              <li key={game.internalId}>
                <TextLink href={gamePath(game.slug, "support")}>{game.shortName} support</TextLink>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );

  return page.status === "placeholder" ? (
    <PlaceholderPage title={page.title} plannedMilestone={page.plannedMilestone ?? "W05"}>
      {content}
    </PlaceholderPage>
  ) : (
    <ReadingLayout title={page.title}>{content}</ReadingLayout>
  );
}
