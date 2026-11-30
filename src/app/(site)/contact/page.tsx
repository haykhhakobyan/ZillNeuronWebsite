import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/blocks/PlaceholderPage";
import { ReadingLayout } from "@/components/layout/ReadingLayout";
import { getContactInformation } from "@/lib/data/site";
import { buildPageMetadata } from "@/lib/utilities/metadata";

/**
 * Content: content/company/contact.json. Only addresses marked verified in
 * content are ever rendered (the loader drops unverified ones).
 */
export function generateMetadata(): Metadata {
  const contact = getContactInformation();
  return buildPageMetadata({ title: "Contact", path: "/contact", indexable: contact.status === "published" });
}

export default function ContactPage() {
  const contact = getContactInformation();
  const content = (
    <>
      <p>{contact.intro}</p>
      {contact.addresses.length > 0 ? (
        <ul className="space-y-3">
          {contact.addresses.map((address) => (
            <li key={address.email}>
              <span className="text-text">{address.label}:</span>{" "}
              <a href={`mailto:${address.email}`} className="text-link underline underline-offset-4">
                {address.email}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
  return contact.status === "placeholder" ? (
    <PlaceholderPage title={contact.title} plannedMilestone={contact.plannedMilestone ?? "W05"}>
      {content}
    </PlaceholderPage>
  ) : (
    <ReadingLayout title={contact.title}>{content}</ReadingLayout>
  );
}
