/**
 * Site-level content access (public-safe): settings, navigation, feature
 * flags, homepage, company pages, contact information and website legal
 * documents. Synchronous because settings are needed by synchronous metadata
 * helpers; all values come from validated files in content/.
 */
import { isFixtureSite } from "@/lib/config/env";
import { getContent, isDraftPreviewActive } from "@/lib/data/content";
import type {
  CompanyPage,
  CompanyPageId,
  ContactInformation,
  FeatureSettings,
  HomepageContent,
  LegalDocument,
  NavigationSettings,
  PortfolioContent,
  SiteSettings,
} from "@/types/content";
import type { SitemapEntry } from "@/lib/content/public-access";

export function getSiteSettings(): SiteSettings {
  return getContent().site();
}

export function getNavigation(): NavigationSettings {
  return getContent().navigation();
}

export function getFeatureFlags(): FeatureSettings {
  return getContent().features();
}

export function getHomepageContent(): HomepageContent {
  return getContent().home();
}

export function getPortfolioContent(): PortfolioContent {
  return getContent().portfolio();
}

export function getCompanyPage(id: CompanyPageId): CompanyPage {
  return getContent().companyPage(id);
}

export function getContactInformation(): ContactInformation {
  return getContent().contact();
}

export function getSiteDocument(type: "privacy-policy" | "terms-of-use"): LegalDocument {
  return getContent().siteDocument(type);
}

export function getSitemapEntries(): SitemapEntry[] {
  return getContent().sitemapEntries();
}

export { isDraftPreviewActive };

export function isFixtureSiteActive(): boolean {
  return isFixtureSite();
}
