import { GameStatus } from "@/components/game/GameStatus";
import { PlatformBadges } from "@/components/game/PlatformBadges";
import { ButtonLink } from "@/components/ui/Button";
import { ResponsiveImage } from "@/components/ui/ResponsiveImage";
import { ArrowRightIcon } from "@/components/ui/icons";
import { gamePath } from "@/lib/config/routes";
import { themeAttributes } from "@/themes/presets";
import type { Game } from "@/types/content";

/**
 * Large featured-game layout used when a single game is featured.
 * The artwork panel previews the game's own theme, signalling that each game
 * keeps its identity inside the ZillNeuron site.
 */
export function GameSpotlight({ game }: { game: Game }) {
  return (
    <article className="grid overflow-hidden rounded-lg border border-border bg-surface lg:grid-cols-2">
      <div
        {...themeAttributes(game.appearance.themePreset)}
        className="zn-paper-grid flex items-center justify-center p-6 sm:p-10"
      >
        <div className="w-full max-w-md">
          <ResponsiveImage
            asset={game.media.hero}
            placeholderLabel={`${game.title} key art`}
            aspectRatio="4 / 3"
            sizes="(min-width: 1024px) 28rem, 90vw"
          />
        </div>
      </div>
      <div className="flex flex-col justify-center gap-5 p-6 sm:p-10">
        <GameStatus game={game} className="self-start" />
        <div>
          <h3 className="text-h2">{game.title}</h3>
          {game.subtitle ? <p className="mt-2 text-body-lg text-text-muted">{game.subtitle}</p> : null}
        </div>
        <p className="text-body-lg text-text-secondary">{game.shortDescription}</p>
        <PlatformBadges platforms={game.platforms} />
        <div>
          <ButtonLink href={gamePath(game.slug)}>
            Explore {game.shortName}
            <ArrowRightIcon size={18} />
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
