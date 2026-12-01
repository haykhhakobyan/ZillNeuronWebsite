import { Section, type SectionTone } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { cx } from "@/lib/utilities/cx";
import type { GameFeature } from "@/types/content";

/** Decorative marker colors cycle through the theme's block tokens (corporate accent otherwise). */
const markers = [
  "var(--zn-game-block-red, var(--zn-color-accent))",
  "var(--zn-game-block-blue, var(--zn-color-accent))",
  "var(--zn-game-block-yellow, var(--zn-color-accent))",
  "var(--zn-game-block-green, var(--zn-color-accent))",
];

interface GameFeatureSectionProps {
  features: readonly GameFeature[];
  title?: string;
  tone?: SectionTone;
}

/**
 * Content-driven feature list (W06): one column on phones, two from 640px and three
 * from 1024px once a game lists five or more features. No cards or nested surfaces;
 * the small block markers are CSS shapes, not game artwork.
 */
export function GameFeatureSection({
  features,
  title = "Features",
  tone = "secondary",
}: GameFeatureSectionProps) {
  if (features.length === 0) return null;
  return (
    <Section labelledBy="game-features-heading" tone={tone} spacing="compact">
      <SectionHeading id="game-features-heading" title={title} />
      <ul
        className={cx("mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2", features.length >= 5 && "lg:grid-cols-3")}
      >
        {features.map((feature, index) => (
          <li key={feature.title} className="flex gap-4">
            <span
              aria-hidden="true"
              className="zn-block-marker mt-1 size-5 shrink-0 rounded-sm border-2 border-border-strong"
              style={{ backgroundColor: markers[index % markers.length] }}
            />
            <div>
              <h3 className="text-h4">{feature.title}</h3>
              <p className="mt-2 text-body text-text-secondary">{feature.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
