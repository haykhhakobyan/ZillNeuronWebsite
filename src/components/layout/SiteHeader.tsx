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
      className="inline-flex min-h-11 items-center rounded-sm"
    >
      <BrandLogo variant="compactHorizontal" size="header" priority />
    </Link>
  );
}

/** Shared ZillNeuron header. Always uses the corporate theme. */
export function SiteHeader() {
  const mainNavigation = getNavigation().main;
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg">
      <Container size="wide" className="flex h-[var(--zn-header-height)] items-center justify-between gap-6">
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
