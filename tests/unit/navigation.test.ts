import { describe, expect, it } from "vitest";
import {
  flattenNavigation,
  footerLegalLinks,
  footerSupportLinks,
  isCurrentPage,
  isNavGroup,
  mandatoryFooterLinks,
} from "@/lib/config/navigation";
import { getNavigation } from "@/lib/data/site";

// W03: main navigation is content (content/settings/navigation.json).
const mainNavigation = getNavigation().main;

describe("navigation configuration", () => {
  it("has the approved top-level items in order", () => {
    expect(mainNavigation.map((i) => i.label)).toEqual(["Home", "Games", "About Us", "Support", "Contact"]);
  });

  it("offers All and Upcoming games (no link to a section that may be empty)", () => {
    const games = mainNavigation.find(isNavGroup);
    expect(games?.children.map((c) => c.href)).toEqual(["/games", "/games/upcoming"]);
  });

  it("always includes the mandatory legal and support links", () => {
    const hrefs = mandatoryFooterLinks.map((l) => l.href);
    expect(hrefs).toEqual(expect.arrayContaining(["/privacy", "/terms", "/support", "/contact"]));
    expect(footerSupportLinks.map((l) => l.href)).toEqual(["/support", "/contact"]);
    expect(footerLegalLinks.map((l) => l.href)).toEqual(["/privacy", "/terms"]);
  });

  it("flattens groups for the mobile menu without duplicates", () => {
    const hrefs = flattenNavigation(mainNavigation).map((l) => l.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs).toContain("/games/upcoming");
  });

  it("marks only exact pages as current", () => {
    expect(isCurrentPage("/games", "/games")).toBe(true);
    expect(isCurrentPage("/games/upcoming", "/games")).toBe(false);
    expect(isCurrentPage("/games", "/games#available")).toBe(false);
  });

  it("keeps the footer explore links from content", () => {
    expect(getNavigation().footer.map((l) => l.href)).toEqual(["/", "/games", "/games/upcoming", "/about"]);
  });
});
