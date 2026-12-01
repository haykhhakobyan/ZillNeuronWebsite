import Image from "next/image";
import { GameStatus } from "@/components/game/GameStatus";
import { PlatformBadges } from "@/components/game/PlatformBadges";
import { AssetPlaceholder } from "@/components/ui/AssetPlaceholder";
import { ButtonLink } from "@/components/ui/Button";
import { ArrowRightIcon } from "@/components/ui/icons";
import { gamePath } from "@/lib/config/routes";
import { themeAttributes } from "@/themes/presets";
import type { Game } from "@/types/content";

/**
 * Large featured-game layout used when a single game is featured.
 * W06: the artwork panel shows the game's promotional artwork (media.promo, e.g. a
 * 1600 × 1200 composition) edge to edge at its own aspect ratio — never cropped.
 * The panel carries the game's theme so its background matches the artwork.
 * Without promo artwork a labelled placeholder is shown (blocks release).
 * The artwork starts inside the first viewport and is the homepage's largest image,
 * so it loads eagerly with high fetch priority.
 */
export function GameSpotlight({ game }: { game: Game }) {
  const { promo } = game.media;
  return (
    <article className="grid overflow-hidden rounded-lg border border-border bg-surface lg:grid-cols-[1.2fr_1fr]">
      <div
        {...themeAttributes(game.appearance.themePreset)}
        className="flex items-center justify-center"
        data-testid="spotlight-art"
      >
        {promo ? (
          <Image
            src={promo.src}
            alt={promo.alt}
            width={promo.width}
            height={promo.height}
            sizes="(min-width: 1280px) 41rem, (min-width: 1024px) 55vw, calc(100vw - 3rem)"
            loading="eager"
            fetchPriority="high"
            className="h-auto w-full"
          />
        ) : (
          <div className="w-full max-w-md p-6 sm:p-10">
            <AssetPlaceholder label={`${game.title} key art`} aspectRatio="4 / 3" />
          </div>
        )}
      </div>
      <div className="flex flex-col justify-center gap-5 p-6 sm:p-10">
        <GameStatus game={game} className="self-start" />
        <div>
          <h3 className="text-h2">{game.title}</h3>
          {game.subtitle ? <p className="mt-2 text-body-lg text-text-muted">{game.subtitle}</p> : null}
        </div>
        <p className="text-body-lg text-text-secondary">{game.shortDescription}</p>
        <PlatformBadges game={game} />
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
