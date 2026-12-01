import { GameCard } from "@/components/game/GameCard";
import type { Game } from "@/types/content";

/**
 * Responsive grid of game cards. Works for one game or many: one column on
 * phones, two from 768px, three from 1024px. Never assumes a fixed count.
 */
export function GameGrid({
  games,
  headingLevel = 3,
  eagerFirst = false,
}: {
  games: readonly Game[];
  headingLevel?: 2 | 3;
  /** Load the first card's artwork eagerly (the grid opens the page, above the fold). */
  eagerFirst?: boolean;
}) {
  return (
    <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {games.map((game, index) => (
        <li key={game.internalId}>
          <GameCard
            game={game}
            headingLevel={headingLevel}
            artLoading={eagerFirst && index === 0 ? "eager" : "lazy"}
          />
        </li>
      ))}
    </ul>
  );
}
