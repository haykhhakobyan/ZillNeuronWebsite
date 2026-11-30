"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentPropsWithoutRef } from "react";
import { isCurrentPage } from "@/lib/config/navigation";
import { cx } from "@/lib/utilities/cx";

type NavLinkProps = Omit<ComponentPropsWithoutRef<typeof Link>, "href"> & { href: string };

/** Navigation link that marks the current page with aria-current and a visible indicator. */
export function NavLink({ href, className, ...rest }: NavLinkProps) {
  const pathname = usePathname();
  const current = isCurrentPage(pathname, href);
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={cx(
        "inline-flex min-h-11 items-center rounded-sm px-3 text-nav text-text-secondary transition-colors duration-150 hover:text-text",
        "aria-[current=page]:text-text aria-[current=page]:underline aria-[current=page]:decoration-accent aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8",
        className,
      )}
      {...rest}
    />
  );
}
