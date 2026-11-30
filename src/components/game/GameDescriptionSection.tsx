import { Markdown } from "@/components/content/Markdown";
import { Section } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { MarkdownContent } from "@/types/content";

/** Optional long-form description from content/games/<slug>/description.md. */
export function GameDescriptionSection({ content }: { content: MarkdownContent | null }) {
  if (!content) return null;
  return (
    <Section labelledBy="game-description-heading">
      <SectionHeading id="game-description-heading" eyebrow="About the game" title="Overview" />
      <div className="mt-8 max-w-reading space-y-6 text-body-lg text-text-secondary">
        <Markdown content={content} />
      </div>
    </Section>
  );
}
