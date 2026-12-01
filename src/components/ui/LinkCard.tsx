import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon } from "@/components/ui/icons";
import { cx } from "@/lib/utilities/cx";

interface LinkCardProps {
  href: string;
  title: string;
  description?: ReactNode;
  /** Heading level of the title within the page outline. */
  headingLevel?: 2 | 3;
  className?: string;
}

/**
 * A card that navigates to one destination. The title is the only link; it is
 * stretched over the card so the whole surface is clickable while screen readers
 * hear a single descriptive link. Never put other interactive elements inside.
 */
export function LinkCard({ href, title, description, headingLevel = 3, className }: LinkCardProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <article
      className={cx(
        "group relative flex h-full flex-col gap-3 rounded-lg border border-border bg-surface p-6",
        "transition-colors duration-150 ease-standard hover:border-border-strong",
        className,
      )}
    >
      <Heading className="text-h4">
        <Link
          href={href}
          className="after:absolute after:inset-0 after:rounded-lg group-hover:underline group-hover:underline-offset-4"
        >
          {title}
        </Link>
      </Heading>
      {description ? <div className="text-body text-text-secondary">{description}</div> : null}
      <span aria-hidden="true" className="mt-auto inline-flex items-center gap-1 pt-2 text-label text-link">
        Open{" "}
        <ArrowRightIcon size={16} className="transition-transform duration-150 group-hover:translate-x-0.5" />
      </span>
    </article>
  );
}
