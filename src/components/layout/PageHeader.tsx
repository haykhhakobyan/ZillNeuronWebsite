import type { ReactNode } from "react";
import { Container, type ContainerSize } from "@/components/layout/Container";
import { cx } from "@/lib/utilities/cx";

interface PageHeaderProps {
  /** Small label above the title (teal: the one accent label per page). */
  eyebrow?: string;
  title: string;
  /** Introductory paragraph. */
  lead?: ReactNode;
  /** Optional content below the lead (actions, notes). */
  children?: ReactNode;
  size?: ContainerSize;
  /** 1 on real pages (the page's only h1); 2 only for previews such as the design-system page. */
  headingLevel?: 1 | 2;
  className?: string;
}

/**
 * Standard page heading for company pages (W05): the page's single <h1>,
 * one optional accent eyebrow and a lead paragraph, with consistent spacing
 * and a hairline separating it from the page body.
 */
export function PageHeader({
  eyebrow,
  title,
  lead,
  children,
  size = "content",
  headingLevel = 1,
  className,
}: PageHeaderProps) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  return (
    <header className={cx("border-b border-border", className)}>
      <Container size={size} className="pt-14 pb-12 sm:pt-20 sm:pb-16">
        {eyebrow ? <p className="mb-4 text-eyebrow uppercase text-link">{eyebrow}</p> : null}
        <Heading className="max-w-[22ch] text-h1">{title}</Heading>
        {lead ? <div className="mt-5 max-w-2xl text-body-lg text-text-secondary">{lead}</div> : null}
        {children ? <div className="mt-8">{children}</div> : null}
      </Container>
    </header>
  );
}
