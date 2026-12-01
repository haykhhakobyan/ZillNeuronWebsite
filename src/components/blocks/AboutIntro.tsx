import { Section } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TextLink } from "@/components/ui/TextLink";
import type { HomepageContent } from "@/types/content";

export type AboutIntroContent = HomepageContent["about"];

/** Concise studio introduction (homepage). No invented history, team or awards. */
export function AboutIntro({ content }: { content: AboutIntroContent }) {
  return (
    <Section labelledBy="about-intro-heading" tone="secondary" spacing="compact">
      <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
        <div>
          <SectionHeading id="about-intro-heading" eyebrow={content.eyebrow} title={content.title} />
          <div className="mt-5 space-y-4 text-body-lg text-text-secondary">
            {content.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          {content.link ? (
            <p className="mt-6">
              <TextLink href={content.link.href}>{content.link.label}</TextLink>
            </p>
          ) : null}
        </div>
        <dl className="self-center border-l-2 border-accent pl-6 sm:pl-8">
          {content.nameMeaning.map((item) => (
            <div key={item.term} className="py-4 first:pt-0 last:pb-0">
              <dt className="font-heading text-h3 text-text">{item.term}</dt>
              <dd className="mt-1 text-body-lg text-text-secondary">{item.meaning}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}
