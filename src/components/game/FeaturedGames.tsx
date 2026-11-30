import { GameCard } from "@/components/game/GameCard";
import { GameSpotlight } from "@/components/game/GameSpotlight";
import { Section } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { Game } from "@/types/content";

interface FeaturedGamesProps {
  games: readonly Game[];
  title?: string;
  description?: string;
}

/**
 * Featured games section. Hidden when empty. One game → spotlight layout;
 * several games → card grid (supports future portfolio growth).
 */
export function FeaturedGames({ games, title = "Featured game", description }: FeaturedGamesProps) {
  if (games.length === 0) return null;
  const [first] = games;
  return (
    <Section labelledBy="featured-games-heading">
      <SectionHeading
        id="featured-games-heading"
        eyebrow="Our games"
        title={games.length > 1 ? "Featured games" : title}
        description={description}
      />
      <div className="mt-10 sm:mt-12">
        {games.length === 1 && first ? (
          <GameSpotlight game={first} />
        ) : (
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {games.map((game) => (
              <li key={game.internalId}>
                <GameCard game={game} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Section>
  );
}
