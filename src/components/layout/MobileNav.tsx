"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CloseIcon, MenuIcon } from "@/components/ui/icons";
import { isCurrentPage, type NavLinkItem } from "@/lib/config/navigation";

interface MobileNavProps {
  links: readonly NavLinkItem[];
  /** Brand element rendered by the server (keeps this component small). */
  logo: ReactNode;
}

/**
 * Mobile navigation using the native modal <dialog>:
 *  - focus moves into the dialog and the rest of the page is inert
 *  - Escape closes it (native), focus returns to the menu button
 *  - selecting a destination closes it
 *  - closes automatically when the viewport reaches the desktop breakpoint
 */
export function MobileNav({ links, logo }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const pathname = usePathname();

  function openMenu() {
    dialogRef.current?.showModal();
    setOpen(true);
  }

  function closeMenu() {
    dialogRef.current?.close();
  }

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    function onChange(event: MediaQueryListEvent) {
      if (event.matches) dialogRef.current?.close();
    }
    desktop.addEventListener("change", onChange);
    return () => desktop.removeEventListener("change", onChange);
  }, []);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
        onClick={openMenu}
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md border border-border px-3 text-nav text-text lg:hidden"
      >
        <MenuIcon />
        <span>Menu</span>
      </button>

      <dialog
        ref={dialogRef}
        id={dialogId}
        aria-label="Site menu"
        onClose={() => setOpen(false)}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-bg p-0 text-text backdrop:bg-brand-deep-black/80 lg:hidden"
      >
        <div className="flex min-h-full flex-col gutter-x">
          <div className="flex h-[var(--zn-header-height)] items-center justify-between border-b border-border">
            {logo}
            <button
              type="button"
              onClick={closeMenu}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md border border-border px-3 text-nav"
            >
              <CloseIcon />
              <span>Close</span>
            </button>
          </div>
          <nav aria-label="Main" className="py-6">
            <ul className="space-y-1">
              {links.map((link) => {
                const current = isCurrentPage(pathname, link.href);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={current ? "page" : undefined}
                      onClick={closeMenu}
                      className="flex min-h-12 items-center rounded-md px-3 text-h4 text-text-secondary hover:bg-surface hover:text-text aria-[current=page]:bg-surface aria-[current=page]:text-text"
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </dialog>
    </>
  );
}
