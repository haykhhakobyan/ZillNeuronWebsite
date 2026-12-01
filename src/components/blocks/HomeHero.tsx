import { Container } from "@/components/layout/Container";
import { ButtonLink } from "@/components/ui/Button";
import { NeuralBackdrop } from "@/components/ui/NeuralBackdrop";
import { ArrowRightIcon } from "@/components/ui/icons";
import { siteConfig } from "@/lib/config/site";
import type { HomepageContent } from "@/types/content";

export type HomeHeroContent = HomepageContent["hero"];

/** The approved slogan split into its two sentences, one per line where space allows. */
const sloganLines = siteConfig.slogan.split(/(?<=\.)\s+/);

/**
 * Homepage hero (W05). Content comes from content/company/home.json; the slogan
 * (the page's <h1>) always comes from the approved, code-defined brand configuration.
 *
 * The company logo is NOT repeated here: it sits in the header directly above, and the
 * slogan carries the brand. The decorative backdrop is an irregular node field —
 * never a stand-in for the approved Neural Z/N symbol.
 *
 * W05 final refinement: height comes from content and padding only (no fixed height) —
 * about 490px at 1440×900, so the featured game card starts in the first viewport. Each
 * slogan sentence is its own line; the fluid display size keeps "Designed to Think." on
 * one line from about 340px wide (two lines at 390px) and lets it wrap naturally below.
 */
export function HomeHero({ content }: { content: HomeHeroContent }) {
  return (
    <section
      aria-labelledby="home-hero-heading"
      className="relative isolate overflow-hidden border-b border-border"
    >
      <NeuralBackdrop className="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden h-full w-full opacity-60 md:block [mask-image:linear-gradient(to_left,black_25%,transparent_85%)] lg:w-3/5" />
      <Container className="py-10 sm:py-14 lg:py-16">
        <div className="max-w-3xl">
          <p className="text-eyebrow uppercase text-link">{content.eyebrow}</p>
          <h1 id="home-hero-heading" className="mt-4 text-display">
            {sloganLines.map((line, index) => (
              <span key={line} className="block">
                {line}
                {index < sloganLines.length - 1 ? " " : null}
              </span>
            ))}
          </h1>
          <p className="mt-5 max-w-2xl text-body-lg text-text-secondary">{content.intro}</p>
          <div className="mt-8 flex flex-wrap gap-4">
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
