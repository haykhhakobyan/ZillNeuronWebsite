import type { ReactNode } from "react";
import { cx } from "@/lib/utilities/cx";

export type ContainerSize = "content" | "wide" | "reading";

const sizeClass: Record<ContainerSize, string> = {
  content: "max-w-content",
  wide: "max-w-wide",
  reading: "max-w-reading",
};

interface ContainerProps {
  size?: ContainerSize;
  className?: string;
  children: ReactNode;
}

export function Container({ size = "content", className, children }: ContainerProps) {
  return <div className={cx("mx-auto w-full gutter-x", sizeClass[size], className)}>{children}</div>;
}
