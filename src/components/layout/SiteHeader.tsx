import Link from "next/link";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { Container } from "@/components/layout/Container";
import { GamesMenu } from "@/components/layout/GamesMenu";
import { MobileNav } from "@/components/layout/MobileNav";
import { NavLink } from "@/components/layout/NavLink";
import { flattenNavigation, isNavGroup } from "@/lib/config/navigation";
import { siteConfig } from "@/lib/config/site";
import { getNavigation } from "@/lib/data/site";

function HomeLogoLink() {
  return (
    <Link
      href="/"
      aria-label={`${siteConfig.name} home`}
      className="inline-flex min-h-11 shrink-0 items-center rounded-sm"
    >
      <BrandLogo variant="compactHorizontal" size="header" priority />
    </Link>
  );
}

/**
 * Shared ZillNeuron header. Always uses the corporate theme.
 * W05: aligned to the 1200px content container so the logo lines up with page
 * content. Logo: the approved compact horizontal export (zillneuron-compact-dark.svg),
 * 26/32/36px tall by viewport (see BrandLogo), never shrunk or stretched, with the
 * full 44px-tall area as the home link.
 */
export function SiteHeader() {
  const mainNavigation = getNavigation().main;
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg">
      <Container className="flex h-[var(--zn-header-height)] items-center justify-between gap-4 sm:gap-6">
        <HomeLogoLink />

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {mainNavigation.map((item) => (
              <li key={item.href}>
                {isNavGroup(item) ? (
                  <GamesMenu item={item} />
                ) : (
                  <NavLink href={item.href}>{item.label}</NavLink>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <MobileNav links={flattenNavigation(mainNavigation)} logo={<HomeLogoLink />} />
      </Container>
    </header>
  );
}
