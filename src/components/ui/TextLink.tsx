import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";
import { cx } from "@/lib/utilities/cx";

type TextLinkProps = ComponentPropsWithoutRef<typeof Link>;

/** Inline text link. Underlined so links are not identified by color alone. */
export function TextLink({ className, ...rest }: TextLinkProps) {
  return (
    <Link
      className={cx(
        "text-link underline decoration-1 underline-offset-4 transition-[text-decoration-thickness] duration-150 hover:decoration-2",
        className,
      )}
      {...rest}
    />
  );
}
