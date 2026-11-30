/**
 * Approved brand constants and infrastructure — source-controlled in code,
 * deliberately NOT editable content. Changing any of these is a reviewed code
 * change. Editable company information (copyright holder, social links,
 * default description …) lives in content/settings/site.json.
 */
export const siteConfig = {
  /** Approved — exact capitalization. */
  name: "ZillNeuron",
  /** Approved — exact wording and punctuation. */
  slogan: "Built to Play. Designed to Think.",
  /** Approved canonical origin (apex domain). Never content-editable. */
  url: "https://zillneuron.com",
  locale: "en-US",
} as const;
