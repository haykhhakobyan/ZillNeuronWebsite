"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type FocusEvent } from "react";
import { ChevronDownIcon } from "@/components/ui/icons";
import { isCurrentPage, type NavGroupItem } from "@/lib/config/navigation";
import { cx } from "@/lib/utilities/cx";

/**
 * Desktop disclosure menu for a navigation group (e.g. Games).
 * Keyboard: Enter/Space toggles, Tab moves through links, Escape closes and
 * returns focus to the button. Closes on outside click, focus leaving the
 * menu, or selecting a destination.
 */
export function GamesMenu({ item }: { item: NavGroupItem }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const inSection = pathname === item.href || pathname.startsWith(`${item.href}/`);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (!rootRef.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
  }

  return (
    <div ref={rootRef} className="relative" onBlur={onBlur}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className={cx(
          "inline-flex min-h-11 items-center gap-1 rounded-sm px-3 text-nav transition-colors duration-150 hover:text-text",
          inSection ? "text-text" : "text-text-secondary",
        )}
      >
        {item.label}
        <ChevronDownIcon
          size={16}
          className={cx("transition-transform duration-150", open && "rotate-180")}
        />
      </button>
      <ul
        id={menuId}
        hidden={!open}
        className="absolute top-full left-0 z-50 mt-2 min-w-56 rounded-md border border-border bg-surface p-2 shadow-raised"
      >
        {item.children.map((child) => {
          const current = isCurrentPage(pathname, child.href);
          return (
            <li key={child.href}>
              <Link
                href={child.href}
                aria-current={current ? "page" : undefined}
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center rounded-sm px-3 text-nav text-text-secondary hover:bg-bg-secondary hover:text-text aria-[current=page]:text-text aria-[current=page]:underline aria-[current=page]:decoration-accent aria-[current=page]:underline-offset-4"
              >
                {child.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
