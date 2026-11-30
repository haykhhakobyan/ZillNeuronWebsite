import type { Metadata } from "next";
import { GameCard } from "@/components/game/GameCard";
import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getAvailableGames, getCatalogueGames, getUpcomingGames } from "@/lib/data/games";
import { buildPageMetadata } from "@/lib/utilities/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Games",
  description: "Games developed and published by ZillNeuron.",
  path: "/games",
  indexable: false,
});

export default async function GamesPage() {
  const [available, upcoming, catalogue] = await Promise.all([
    getAvailableGames(),
    getUpcomingGames(),
    getCatalogueGames(),
  ]);

  return (
    <>
      <div className="border-b border-border">
        <Container className="py-16 sm:py-20">
          <p className="text-eyebrow uppercase text-link">Portfolio</p>
          <h1 className="mt-4 text-h1">Games</h1>
          <p className="mt-5 max-w-2xl text-body-lg text-text-secondary">
            Every game from ZillNeuron — released titles and the ones we are still building.
          </p>
        </Container>
      </div>

      <Section id="available" labelledBy="available-heading">
        <SectionHeading id="available-heading" title="Available now" />
        {available.length > 0 ? (
          <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {available.map((game) => (
              <li key={game.internalId}>
                <GameCard game={game} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 max-w-2xl text-body-lg text-text-secondary">
            {catalogue.some((game) => game.lifecycle !== "discontinued")
              ? "No ZillNeuron games are currently available in app stores."
              : "No ZillNeuron games have been released yet. See what is in development below."}
          </p>
        )}
      </Section>

      {upcoming.length > 0 ? (
        <Section id="upcoming" labelledBy="upcoming-heading" tone="surface">
          <SectionHeading id="upcoming-heading" title="In development & upcoming" />
          <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((game) => (
              <li key={game.internalId}>
                <GameCard game={game} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {/* Released games without a store listing and discontinued games. Hidden when empty. */}
      {catalogue.length > 0 ? (
        <Section id="more-games" labelledBy="more-games-heading">
          <SectionHeading id="more-games-heading" title="More games" />
          <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {catalogue.map((game) => (
              <li key={game.internalId}>
                <GameCard game={game} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </>
  );
}
