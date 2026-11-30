import Link from "next/link";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { Container } from "@/components/layout/Container";
import { mandatoryFooterLinks, type NavLinkItem } from "@/lib/config/navigation";
import { getFeatureFlags, getNavigation, getSiteSettings } from "@/lib/data/site";

function FooterLinkList({ title, id, links }: { title: string; id: string; links: readonly NavLinkItem[] }) {
  return (
    <nav aria-labelledby={id}>
      <h2 id={id} className="text-label text-text">
        {title}
      </h2>
      <ul className="mt-3 space-y-1">
        {links.map((link) => (
          <li key={`${id}-${link.href}`}>
            <Link
              href={link.href}
              className="inline-flex min-h-11 items-center text-body-sm text-text-muted underline-offset-4 hover:text-text hover:underline sm:min-h-9"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * Shared ZillNeuron footer. Explore links, social links and legal lines come
 * from content; legal/support links are code-defined and always present.
 */
export function SiteFooter() {
  const year = new Date().getFullYear();
  const { company } = getSiteSettings();
  const footerNavigation = getNavigation().footer;
  const socialLinks = getFeatureFlags().footerSocialLinks ? company.socialLinks : [];
  const { legalLines } = company;

  return (
    <footer className="border-t border-border bg-bg">
      <Container size="wide" className="py-12 lg:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
          <div>
            <BrandLogo variant="horizontal" size="footer" />
            <p className="mt-4 text-body-sm text-text-muted">{company.slogan}</p>
          </div>
          <FooterLinkList title="Explore" id="footer-explore" links={footerNavigation} />
          <FooterLinkList title="Legal & support" id="footer-legal" links={mandatoryFooterLinks} />
          {socialLinks.length > 0 ? (
            <FooterLinkList title="Follow" id="footer-social" links={socialLinks} />
          ) : null}
        </div>

        <div className="mt-12 border-t border-border pt-6 text-caption text-text-muted">
          <p>
            © {year} {company.copyrightHolder}
          </p>
          {legalLines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </Container>
    </footer>
  );
}
