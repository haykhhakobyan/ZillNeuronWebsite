import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/blocks/PlaceholderPage";
import { PageHeader } from "@/components/layout/PageHeader";
import { Section } from "@/components/layout/Section";
import { ButtonLink } from "@/components/ui/Button";
import { ArrowRightIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/Notice";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getContactInformation } from "@/lib/data/site";
import { buildPageMetadata } from "@/lib/utilities/metadata";
import type { ContactPurpose } from "@/types/content";

const purposeOrder: readonly ContactPurpose[] = ["general", "support", "privacy", "business", "press"];

/**
 * Contact (W05). Content: content/company/contact.json. Only addresses marked
 * verified in content are ever rendered (the loader drops unverified ones), one
 * card per purpose that has an address. With no verified address the page says so
 * and renders no email action. No form, no backend.
 */
export function generateMetadata(): Metadata {
  const contact = getContactInformation();
  return buildPageMetadata({
    title: contact.title,
    description: contact.intro,
    path: "/contact",
    indexable: contact.status === "published",
  });
}

export default function ContactPage() {
  const contact = getContactInformation();
  if (contact.status === "placeholder") {
    return (
      <PlaceholderPage title={contact.title} plannedMilestone={contact.plannedMilestone ?? "W09"}>
        <p>{contact.intro}</p>
      </PlaceholderPage>
    );
  }
  const addresses = [...contact.addresses].sort(
    (a, b) => purposeOrder.indexOf(a.purpose) - purposeOrder.indexOf(b.purpose),
  );

  return (
    <>
      <PageHeader eyebrow={contact.eyebrow} title={contact.title} />
      <Section labelledBy="contact-email-heading" spacing="compact">
        <SectionHeading id="contact-email-heading" title="Email" size="compact" />
        <div className="mt-6">
          {addresses.length > 0 ? (
            <>
              <p className="max-w-2xl text-body-lg text-text-secondary">{contact.intro}</p>
              <ul className="mt-8 grid gap-6 md:grid-cols-2">
                {addresses.map((address) => (
                  <li key={address.email} className="rounded-lg border border-border bg-surface p-6">
                    <h3 className="text-h4">{address.label}</h3>
                    <a
                      href={`mailto:${address.email}`}
                      className="mt-2 inline-flex min-h-11 items-center break-all text-body-lg text-link underline underline-offset-4"
                    >
                      {address.email}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <Notice title="Business email: being set up" className="max-w-3xl">
              <p>{contact.intro}</p>
            </Notice>
          )}
        </div>
      </Section>
      {contact.supportPrompt ? (
        <Section labelledBy="contact-support-heading" spacing="compact" tone="surface">
          <div className="max-w-2xl">
            <h2 id="contact-support-heading" className="text-h3">
              {contact.supportPrompt.title}
            </h2>
            <p className="mt-3 text-body-lg text-text-secondary">{contact.supportPrompt.body}</p>
            <ButtonLink href={contact.supportPrompt.link.href} variant="secondary" className="mt-6">
              {contact.supportPrompt.link.label}
              <ArrowRightIcon size={18} />
            </ButtonLink>
          </div>
        </Section>
      ) : null}
    </>
  );
}
