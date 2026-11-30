import type { Metadata } from "next";
import { GameCard } from "@/components/game/GameCard";
import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { TextLink } from "@/components/ui/TextLink";
import { getUpcomingGames } from "@/lib/data/games";
import { buildPageMetadata } from "@/lib/utilities/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Upcoming games",
  description: "ZillNeuron games currently in development.",
  path: "/games/upcoming",
  indexable: false,
});

export default async function UpcomingGamesPage() {
  const upcoming = await getUpcomingGames();

  return (
    <>
      <div className="border-b border-border">
        <Container className="py-16 sm:py-20">
          <p className="text-eyebrow uppercase text-link">Games</p>
          <h1 className="mt-4 text-h1">Upcoming games</h1>
          <p className="mt-5 max-w-2xl text-body-lg text-text-secondary">
            Publicly announced games that are in development or testing.
          </p>
        </Container>
      </div>
      <Section labelledBy="upcoming-list-heading">
        <h2 id="upcoming-list-heading" className="sr-only">
          Upcoming games list
        </h2>
        {upcoming.length > 0 ? (
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((game) => (
              <li key={game.internalId}>
                <GameCard game={game} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body-lg text-text-secondary">
            There are no announced upcoming games right now. <TextLink href="/games">See all games</TextLink>.
          </p>
        )}
      </Section>
    </>
  );
}
