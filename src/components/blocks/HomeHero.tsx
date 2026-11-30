import { BrandLogo } from "@/components/layout/BrandLogo";
import { Container } from "@/components/layout/Container";
import { ButtonLink } from "@/components/ui/Button";
import { NeuralBackdrop } from "@/components/ui/NeuralBackdrop";
import { ArrowRightIcon } from "@/components/ui/icons";
import { siteConfig } from "@/lib/config/site";
import type { HomepageContent } from "@/types/content";

export type HomeHeroContent = HomepageContent["hero"];

/**
 * Homepage hero. Content comes from content/company/home.json; the slogan
 * always comes from the approved, code-defined brand configuration.
 */
export function HomeHero({ content }: { content: HomeHeroContent }) {
  return (
    <section
      aria-labelledby="home-hero-heading"
      className="relative isolate overflow-hidden border-b border-border"
    >
      <NeuralBackdrop className="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden h-full w-full opacity-70 md:block [mask-image:linear-gradient(to_left,black_25%,transparent_85%)] lg:w-3/5" />
      <Container className="py-20 sm:py-24 lg:py-32">
        <div className="max-w-3xl">
          <BrandLogo variant="horizontal" size="hero" priority />
          <p className="mt-10 text-eyebrow uppercase text-link">{content.eyebrow}</p>
          <h1 id="home-hero-heading" className="mt-4 text-display">
            {siteConfig.slogan}
          </h1>
          <p className="mt-6 max-w-2xl text-body-lg text-text-secondary">{content.intro}</p>
          <ul
            aria-label="Genres we build for"
            className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-label text-text-muted"
          >
            {content.genres.map((genre) => (
              <li key={genre} className="flex items-center gap-2">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
                {genre}
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap gap-4">
            <ButtonLink href={content.primaryAction.href}>
              {content.primaryAction.label}
              <ArrowRightIcon size={18} />
            </ButtonLink>
            {content.secondaryAction ? (
              <ButtonLink href={content.secondaryAction.href} variant="secondary">
                {content.secondaryAction.label}
              </ButtonLink>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}
