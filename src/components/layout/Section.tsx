import type { ReactNode } from "react";
import { Container, type ContainerSize } from "@/components/layout/Container";
import { cx } from "@/lib/utilities/cx";

export type SectionTone = "default" | "secondary" | "surface";

const toneClass: Record<SectionTone, string> = {
  default: "bg-bg",
  secondary: "bg-bg-secondary",
  surface: "bg-surface",
};

interface SectionProps {
  /** id of the visible heading that names this section. */
  labelledBy?: string;
  id?: string;
  tone?: SectionTone;
  size?: ContainerSize;
  /** "compact" (48–80px) for short sections such as page bodies under a PageHeader. */
  spacing?: "default" | "compact";
  className?: string;
  children: ReactNode;
}

/** Vertical page section with consistent rhythm (64–128px) and a container. */
export function Section({
  labelledBy,
  id,
  tone = "default",
  size = "content",
  spacing = "default",
  className,
  children,
}: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cx(spacing === "compact" ? "section-y-compact" : "section-y", toneClass[tone], className)}
    >
      <Container size={size}>{children}</Container>
    </section>
  );
}
