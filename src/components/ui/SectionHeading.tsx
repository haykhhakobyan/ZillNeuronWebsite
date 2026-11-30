import type { ReactNode } from "react";
import { cx } from "@/lib/utilities/cx";

interface SectionHeadingProps {
  id?: string;
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  /** Heading level; sections default to h2. */
  level?: 2 | 3;
  align?: "start" | "center";
  className?: string;
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  level = 2,
  align = "start",
  className,
}: SectionHeadingProps) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <div className={cx("max-w-3xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow ? <p className="mb-3 text-eyebrow uppercase text-text-muted">{eyebrow}</p> : null}
      <Heading id={id} className={level === 2 ? "text-h2" : "text-h3"}>
        {title}
      </Heading>
      {description ? <p className="mt-4 text-body-lg text-text-secondary">{description}</p> : null}
    </div>
  );
}
