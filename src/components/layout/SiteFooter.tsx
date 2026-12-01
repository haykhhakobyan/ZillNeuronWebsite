import Link from "next/link";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { Container } from "@/components/layout/Container";
import { footerLegalLinks, footerSupportLinks, type NavLinkItem } from "@/lib/config/navigation";
import { getFeatureFlags, getNavigation, getSiteSettings } from "@/lib/data/site";

function FooterLinkList({
  title,
  id,
  links,
  className,
}: {
  title: string;
  id: string;
  links: readonly NavLinkItem[];
  className?: string;
}) {
  return (
    <nav aria-labelledby={id} className={className}>
      <h2 id={id} className="text-label text-text">
        {title}
      </h2>
      <ul className="mt-2 sm:mt-3 sm:space-y-1">
        {links.map((link) => (
          <li key={`${id}-${link.href}`}>
            <Link
              href={link.href}
              className="inline-flex min-h-11 items-center text-body-sm text-text-muted underline-offset-4 transition-colors duration-150 hover:text-text hover:underline sm:min-h-9"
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
 * Shared ZillNeuron footer (W05).
 *  - Brand: approved horizontal logo, slogan, short studio description from
 *    content/settings/site.json.
 *  - Explore: content (content/settings/navigation.json "footer").
 *  - Support and Legal: code-defined and always present — content and feature
 *    flags can never remove them.
 *  - Follow: only when verified social URLs exist in content.
 * Phones (below 640px, W05 final refinement): Explore and Support side by side;
 * Privacy Policy and Terms of Use move to a compact legal row beside the copyright.
 * The same "Legal" navigation is rendered once per layout — the other copy is
 * display:none, so assistive technology always finds exactly one.
 * The copyright year is the build year (pages are pre-rendered); no legal-entity
 * suffix until the company registration is verified.
 */
export function SiteFooter() {
  const year = new Date().getFullYear();
  const { company } = getSiteSettings();
  const footerNavigation = getNavigation().footer;
  const socialLinks = getFeatureFlags().footerSocialLinks ? company.socialLinks : [];
  const { legalLines } = company;

  return (
    <footer className="border-t border-border bg-bg">
      <Container className="py-10 sm:py-12 lg:py-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 sm:gap-y-10 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))] lg:gap-8">
          <div className="col-span-2 sm:col-span-3 lg:col-span-1 lg:pr-12">
            <BrandLogo variant="horizontal" size="footer" />
            <p className="mt-4 font-heading text-body font-semibold text-text sm:mt-5">{company.slogan}</p>
            {company.description ? (
              <p className="mt-2 max-w-sm text-body-sm text-text-muted">{company.description}</p>
            ) : null}
          </div>
          {footerNavigation.length > 0 ? (
            <FooterLinkList title="Explore" id="footer-explore" links={footerNavigation} />
          ) : null}
          <FooterLinkList title="Support" id="footer-support" links={footerSupportLinks} />
          <FooterLinkList
            title="Legal"
            id="footer-legal"
            links={footerLegalLinks}
            className="hidden sm:block"
          />
          {socialLinks.length > 0 ? (
            <FooterLinkList title="Follow" id="footer-social" links={socialLinks} />
          ) : null}
        </div>

        <div className="mt-8 flex flex-col gap-1 border-t border-border pt-4 text-caption text-text-muted sm:mt-12 sm:flex-row sm:justify-between sm:pt-6">
          <nav aria-label="Legal" className="sm:hidden">
            <ul className="flex flex-wrap gap-x-6">
              {footerLegalLinks.map((link) => (
                <li key={`footer-legal-compact-${link.href}`}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-11 items-center text-body-sm text-text-muted underline-offset-4 hover:text-text hover:underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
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
