import type { Metadata } from "next";
import { ResourceDocumentView } from "@/components/blocks/ResourceDocumentView";
import { getSiteDocument } from "@/lib/data/site";
import { buildPageMetadata } from "@/lib/utilities/metadata";

/** Content: content/company/terms.md. Indexable only once approved. */
export function generateMetadata(): Metadata {
  const document = getSiteDocument("terms-of-use");
  return buildPageMetadata({
    title: "Terms of Use",
    path: "/terms",
    indexable: document.status === "approved",
  });
}

export default function WebsiteTermsPage() {
  return <ResourceDocumentView document={getSiteDocument("terms-of-use")} />;
}
