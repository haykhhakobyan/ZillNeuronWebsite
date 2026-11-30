import { GameCard } from "@/components/game/GameCard";
import { Section } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { Game } from "@/types/content";

interface UpcomingGamesProps {
  games: readonly Game[];
  headingId?: string;
}

/** Publicly announced upcoming games. Renders nothing when there are none. */
export function UpcomingGames({ games, headingId = "upcoming-games-heading" }: UpcomingGamesProps) {
  if (games.length === 0) return null;
  return (
    <Section labelledBy={headingId} tone="surface">
      <SectionHeading id={headingId} eyebrow="In the works" title="Upcoming games" />
      <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {games.map((game) => (
          <li key={game.internalId}>
            <GameCard game={game} />
          </li>
        ))}
      </ul>
    </Section>
  );
}
