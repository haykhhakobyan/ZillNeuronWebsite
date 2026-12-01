/**
 * Navigation helpers.
 *
 * Main and footer navigation are content (content/settings/navigation.json,
 * read through src/lib/data/site.ts). `mandatoryFooterLinks` deliberately stay
 * in code: legal and support resources must never depend on editable content
 * or feature flags.
 */
import type { LinkItem, NavigationGroup, NavigationItem } from "@/types/content";

export type NavLinkItem = LinkItem;
export type NavGroupItem = NavigationGroup;
export type NavItem = NavigationItem;

export function isNavGroup(item: NavItem): item is NavGroupItem {
  return "children" in item;
}

/** Footer "Support" column — always rendered by code. */
export const footerSupportLinks: readonly NavLinkItem[] = [
  { label: "Player Support", href: "/support" },
  { label: "Contact", href: "/contact" },
];

/** Footer "Legal" column — always rendered by code. */
export const footerLegalLinks: readonly NavLinkItem[] = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms of Use", href: "/terms" },
];

/** Always rendered by code. Not removable through content or feature flags. */
export const mandatoryFooterLinks: readonly NavLinkItem[] = [...footerSupportLinks, ...footerLegalLinks];

/** Flattened list for the mobile menu (groups expanded into their children). */
export function flattenNavigation(items: readonly NavItem[]): NavLinkItem[] {
  return items.flatMap((item) =>
    isNavGroup(item) ? item.children : [{ label: item.label, href: item.href }],
  );
}

/**
 * True when `href` is exactly the current page. Links with a fragment
 * (e.g. "/games#available") point into a page section and are never "current".
 */
export function isCurrentPage(pathname: string, href: string): boolean {
  if (href.includes("#")) return false;
  return pathname === href;
}
