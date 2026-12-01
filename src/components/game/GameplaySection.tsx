import Image from "next/image";
import { Section } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { cx } from "@/lib/utilities/cx";
import type { Game } from "@/types/content";

/**
 * "How it plays" (W06). Text from game.json (gameplay, optional gameplayTitle).
 * When the game supplies a transparent logo mark (media.logo), it is shown beside
 * the text as a decorative illustration of the game's identity (alt="": the heading
 * and text carry the meaning). No playable or simulated gameplay is rendered.
 */
export function GameplaySection({ game }: { game: Pick<Game, "gameplay" | "gameplayTitle" | "media"> }) {
  if (!game.gameplay) return null;
  const { logo } = game.media;
  return (
    <Section labelledBy="gameplay-heading" spacing="compact">
      <div className={cx("grid items-center gap-8 lg:gap-16", logo && "lg:grid-cols-[minmax(0,1fr)_auto]")}>
        <div className="max-w-reading">
          <SectionHeading
            id="gameplay-heading"
            eyebrow={game.gameplayTitle ? "How it plays" : "Gameplay"}
            title={game.gameplayTitle ?? "How it plays"}
          />
          <p className="mt-6 text-body-lg text-text-secondary">{game.gameplay}</p>
        </div>
        {logo ? (
          <Image
            src={logo.src}
            alt=""
            width={logo.width}
            height={logo.height}
            sizes="(min-width: 1024px) 15rem, 8rem"
            className="order-first h-auto w-32 lg:order-none lg:w-60"
            data-testid="gameplay-logo"
          />
        ) : null}
      </div>
    </Section>
  );
}
