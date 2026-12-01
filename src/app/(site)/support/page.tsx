import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/blocks/PlaceholderPage";
import { SupportDirectory } from "@/components/blocks/SupportDirectory";
import { Markdown } from "@/components/content/Markdown";
import { Container } from "@/components/layout/Container";
import { PageHeader } from "@/components/layout/PageHeader";
import { Section } from "@/components/layout/Section";
import { Notice } from "@/components/ui/Notice";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getSupportDirectory } from "@/lib/data/games";
import { getCompanyPage, getContactInformation } from "@/lib/data/site";
import { buildPageMetadata } from "@/lib/utilities/metadata";

/**
 * Company support hub (W05). Text: content/company/support.md. Game entries are
 * generated (getSupportDirectory) — never a hard-coded game list. Only verified
 * contact addresses are shown; until the business mailbox exists (W09) the hub
 * says so plainly instead of showing a contact action.
 */
export function generateMetadata(): Metadata {
  const page = getCompanyPage("support");
  return buildPageMetadata({
    title: page.title,
    description: page.description,
    path: "/support",
    indexable: page.status === "published",
  });
}

export default async function SupportPage() {
  const page = getCompanyPage("support");
  const contact = getContactInformation();
  const games = await getSupportDirectory();
  const supportAddresses = contact.addresses.filter(
    (a) => a.purpose === "support" || a.purpose === "general",
  );

  if (page.status === "placeholder") {
    return (
      <PlaceholderPage title={page.title} plannedMilestone={page.plannedMilestone ?? "W05"}>
        {page.body ? <Markdown content={page.body} /> : null}
      </PlaceholderPage>
    );
  }

  return (
    <>
      <PageHeader eyebrow={page.eyebrow} title={page.title} lead={page.lead ? <p>{page.lead}</p> : null} />

      <Section labelledBy="game-support-heading" spacing="compact">
        <SectionHeading id="game-support-heading" title="Game support" size="compact" />
        <div className="mt-8">
          {games.length > 0 ? (
            <SupportDirectory games={games} />
          ) : (
            <p className="text-body-lg text-text-secondary">No game support pages are available yet.</p>
          )}
        </div>
      </Section>

      {page.body ? (
        <div className="section-y-compact border-t border-border bg-surface">
          <Container className="text-body-lg text-text-secondary">
            <div className="max-w-4xl">
              <Markdown content={page.body} variant="editorial" />
            </div>
          </Container>
        </div>
      ) : null}

      <Section labelledBy="support-contact-heading" spacing="compact">
        <SectionHeading id="support-contact-heading" title="Contacting us" size="compact" />
        <div className="mt-6 max-w-3xl">
          {supportAddresses.length > 0 ? (
            <ul className="space-y-2 text-body-lg text-text-secondary">
              {supportAddresses.map((address) => (
                <li key={address.email}>
                  <span className="text-text">{address.label}:</span>{" "}
                  <a href={`mailto:${address.email}`} className="text-link underline underline-offset-4">
                    {address.email}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <Notice title="Business email: being set up">
              <p>{contact.intro}</p>
            </Notice>
          )}
        </div>
      </Section>
    </>
  );
}
