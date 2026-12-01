import type { Metadata } from "next";
import { GameGrid } from "@/components/game/GameGrid";
import { PageHeader } from "@/components/layout/PageHeader";
import { Section } from "@/components/layout/Section";
import { TextLink } from "@/components/ui/TextLink";
import { getUpcomingGames } from "@/lib/data/games";
import { getPortfolioContent } from "@/lib/data/site";
import { buildPageMetadata } from "@/lib/utilities/metadata";

export function generateMetadata(): Metadata {
  const text = getPortfolioContent().upcoming;
  return buildPageMetadata({
    title: text.title,
    description: text.intro,
    path: "/games/upcoming",
    indexable: false,
  });
}

/**
 * Upcoming Games (W05). Text: content/company/portfolio.json. Lists published
 * pre-release games only — a released game waiting for another platform is not
 * "upcoming" (it stays in the portfolio with that platform marked "Coming soon").
 * No release calendars, pre-orders or sign-up forms.
 */
export default async function UpcomingGamesPage() {
  const text = getPortfolioContent().upcoming;
  const upcoming = await getUpcomingGames();

  return (
    <>
      <PageHeader eyebrow={text.eyebrow} title={text.title} lead={<p>{text.intro}</p>} />
      <Section labelledBy="upcoming-list-heading" spacing="compact">
        <h2 id="upcoming-list-heading" className="sr-only">
          Announced upcoming games
        </h2>
        {upcoming.length > 0 ? (
          <GameGrid games={upcoming} eagerFirst />
        ) : (
          <p className="text-body-lg text-text-secondary">
            {text.empty} <TextLink href={text.emptyLink.href}>{text.emptyLink.label}</TextLink>.
          </p>
        )}
      </Section>
    </>
  );
}
