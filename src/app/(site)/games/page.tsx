import type { Metadata } from "next";
import { GameGrid } from "@/components/game/GameGrid";
import { PageHeader } from "@/components/layout/PageHeader";
import { Section } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getAvailableGames, getCatalogueGames, getUpcomingGames } from "@/lib/data/games";
import { getPortfolioContent } from "@/lib/data/site";
import { buildPageMetadata } from "@/lib/utilities/metadata";

export function generateMetadata(): Metadata {
  const text = getPortfolioContent().games;
  return buildPageMetadata({ title: text.title, description: text.intro, path: "/games", indexable: false });
}

/**
 * Games portfolio (W05). Text: content/company/portfolio.json. Collections come
 * from the central W04 visibility rules; every section is hidden when empty, so
 * the page never shows an empty "Available now" heading.
 *   available  — listed, released, with an active store action
 *   upcoming   — listed pre-release games
 *   catalogue  — listed released games without a store action, and discontinued games
 */
export default async function GamesPage() {
  const text = getPortfolioContent().games;
  const [available, upcoming, catalogue] = await Promise.all([
    getAvailableGames(),
    getUpcomingGames(),
    getCatalogueGames(),
  ]);
  const sections = [
    { id: "available", games: available, copy: text.available },
    { id: "upcoming", games: upcoming, copy: text.upcoming },
    { id: "more-games", games: catalogue, copy: text.catalogue },
  ].filter((section) => section.games.length > 0);

  return (
    <>
      <PageHeader eyebrow={text.eyebrow} title={text.title} lead={<p>{text.intro}</p>} />
      {sections.length === 0 ? (
        <Section spacing="compact">
          <p className="max-w-2xl text-body-lg text-text-secondary">{text.empty}</p>
        </Section>
      ) : (
        sections.map((section, index) => (
          <Section
            key={section.id}
            id={section.id}
            labelledBy={`${section.id}-heading`}
            spacing="compact"
            tone={index % 2 === 1 ? "surface" : "default"}
          >
            <SectionHeading
              id={`${section.id}-heading`}
              title={section.copy.title}
              description={section.copy.description}
            />
            <div className="mt-8">
              <GameGrid games={section.games} eagerFirst={index === 0} />
            </div>
          </Section>
        ))
      )}
    </>
  );
}
