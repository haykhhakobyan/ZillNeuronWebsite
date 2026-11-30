import type { ReactNode } from "react";
import { cx } from "@/lib/utilities/cx";

interface CardProps {
  as?: "div" | "article" | "li";
  children: ReactNode;
  className?: string;
}

/** Basic surface. Restrained: thin border, no glow, no glass effects. */
export function Card({ as: Tag = "div", children, className }: CardProps) {
  return <Tag className={cx("rounded-lg border border-border bg-surface p-6", className)}>{children}</Tag>;
}
