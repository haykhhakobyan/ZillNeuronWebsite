import { Section, type SectionTone } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { GameFeature } from "@/types/content";

/** Decorative marker colors cycle through the theme's accent tokens. */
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

export function GameFeatureSection({
  features,
  title = "Features",
  tone = "secondary",
}: GameFeatureSectionProps) {
  if (features.length === 0) return null;
  return (
    <Section labelledBy="game-features-heading" tone={tone}>
      <SectionHeading id="game-features-heading" title={title} />
      <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
        {features.map((feature, index) => (
          <li key={feature.title} className="flex gap-4">
            <span
              aria-hidden="true"
              className="mt-1.5 size-5 shrink-0 rounded-sm border-2 border-border-strong"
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
