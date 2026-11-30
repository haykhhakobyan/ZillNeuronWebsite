import { Section } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { GameFaq } from "@/types/content";

/** Frequently asked questions. Renders nothing when there are none. */
export function GameFaqSection({ faq }: { faq: readonly GameFaq[] }) {
  if (faq.length === 0) return null;
  return (
    <Section labelledBy="game-faq-heading" tone="secondary">
      <SectionHeading id="game-faq-heading" title="Frequently asked questions" />
      <dl className="mt-10 max-w-reading space-y-8">
        {faq.map((item) => (
          <div key={item.question}>
            <dt className="text-h4 text-text">{item.question}</dt>
            <dd className="mt-2 text-body-lg text-text-secondary">{item.answer}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
