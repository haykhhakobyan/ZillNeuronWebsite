import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { GameStatus } from "@/components/game/GameStatus";
import { PlatformBadges } from "@/components/game/PlatformBadges";
import { ResponsiveImage } from "@/components/ui/ResponsiveImage";
import { cx } from "@/lib/utilities/cx";
import { assetRatio, isPortrait } from "@/lib/utilities/media";
import { storeActions } from "@/lib/data/visibility";
import type { Game } from "@/types/content";

/**
 * Game landing-page hero (W06). Rendered inside the game's themed content area.
 *
 * - The page heading is always the text title; artwork never replaces it.
 * - The approved app icon (media.icon) sits beside the status badge.
 * - The key art (media.hero) keeps its own aspect ratio: a portrait capture sits in a
 *   narrow column beside the text, a landscape image takes half the width. Phones show
 *   the text first and a size-limited image after it.
 * - The key art is not preloaded or prioritised: on phones the LCP element is the text
 *   above it, and a prioritised image competed with the fonts (W06 Lighthouse: mobile
 *   LCP median 3.0 s prioritised vs 2.0–2.3 s browser-managed; desktop 0.7 s either way).
 * - No download button or store badge until storeActions() allows one.
 */
export function GameHero({ game }: { game: Game }) {
  const hasStoreAction = storeActions(game).length > 0;
  const { hero, icon } = game.media;
  const portrait = hero ? isPortrait(hero) : true;
  // Kept as JSX text (not a template string) so the existing sentence renders exactly as in W02/W03.
  const availabilityNote =
    game.lifecycle === "discontinued" ? (
      <>{game.shortName} has been discontinued and is no longer offered in app stores.</>
    ) : game.lifecycle === "released" ? (
      <>{game.shortName} is not currently available in app stores.</>
    ) : (
      <>
        {game.shortName} is not yet available in app stores. Store links will appear here once the official
        release is published.
      </>
    );
  return (
    <section aria-labelledby="game-title" className="zn-paper-grid border-b border-border">
      <Container
        className={cx(
          "grid items-center gap-10 py-10 sm:py-14 lg:gap-16 lg:py-16",
          portrait ? "lg:grid-cols-[minmax(0,1fr)_auto]" : "lg:grid-cols-2",
        )}
      >
        <div className="max-w-2xl">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 text-body-sm text-text-muted">
              <li>
                <Link href="/games" className="underline underline-offset-4 hover:text-text">
                  Games
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-text-secondary">
                {game.shortName}
              </li>
            </ol>
          </nav>

          <div className="mt-6 flex items-center gap-4">
            {icon ? (
              <Image
                src={icon.src}
                alt=""
                width={icon.width}
                height={icon.height}
                sizes="64px"
                className="size-14 shrink-0 rounded-[22%] shadow-md sm:size-16"
                data-testid="game-hero-icon"
              />
            ) : null}
            <GameStatus game={game} />
          </div>

          <h1 id="game-title" className="mt-5 text-h1">
            {game.title}
          </h1>
          {game.subtitle ? (
            <p className="mt-3 text-body-lg font-semibold text-text-secondary">{game.subtitle}</p>
          ) : null}
          <p className="mt-5 max-w-xl text-body-lg text-text-secondary">{game.shortDescription}</p>

          <div className="mt-8">
            <h2 className="text-label text-text">Platforms</h2>
            <PlatformBadges game={game} storeLinks gameName={game.shortName} className="mt-3" />
            {!hasStoreAction ? <p className="mt-3 text-body-sm text-text-muted">{availabilityNote}</p> : null}
          </div>
        </div>

        <div
          className={cx(
            "mx-auto w-full",
            portrait ? "max-w-[15rem] sm:max-w-[17rem] lg:w-[19rem] lg:max-w-none" : "max-w-2xl",
          )}
        >
          <ResponsiveImage
            asset={hero}
            placeholderLabel={`${game.shortName} key art or gameplay capture`}
            aspectRatio={hero ? assetRatio(hero) : "9 / 16"}
            sizes={
              portrait
                ? "(min-width: 1024px) 19rem, (min-width: 640px) 17rem, 15rem"
                : "(min-width: 1024px) 40vw, 90vw"
            }
            fit="contain"
            className={
              hero ? "rounded-xl border border-border shadow-[0_24px_48px_-24px_rgb(0_0_0/0.45)]" : undefined
            }
          />
        </div>
      </Container>
    </section>
  );
}
