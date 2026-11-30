import type { Metadata } from "next";
import { ResourceDocumentView } from "@/components/blocks/ResourceDocumentView";
import { getSiteDocument } from "@/lib/data/site";
import { buildPageMetadata } from "@/lib/utilities/metadata";

/** Content: content/company/privacy.md. Indexable only once approved. */
export function generateMetadata(): Metadata {
  const document = getSiteDocument("privacy-policy");
  return buildPageMetadata({
    title: "Privacy Policy",
    path: "/privacy",
    indexable: document.status === "approved",
  });
}

export default function WebsitePrivacyPage() {
  return <ResourceDocumentView document={getSiteDocument("privacy-policy")} />;
}
