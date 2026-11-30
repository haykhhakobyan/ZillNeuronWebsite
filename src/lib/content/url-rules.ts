/**
 * URL safety rules shared by JSON schemas, Markdown validation and the
 * Markdown renderer. Self-contained (no path aliases) so it can also be used
 * from next.config.ts.
 *
 * Allowed:  internal paths ("/games", "/games#available"), in-page fragments
 *           ("#section"), https URLs without credentials, and mailto: links.
 * Rejected: javascript:, data:, vbscript:, file:, http:, protocol-relative
 *           ("//host"), relative paths ("about"), backslashes, ".." segments,
 *           whitespace and control characters.
 */
export type HrefKind = "internal" | "fragment" | "https" | "mailto";

export type HrefCheck = { ok: true; kind: HrefKind } | { ok: false; reason: string; fix: string };

const CONTROL_OR_SPACE = /[\s\u0000-\u001f\u007f]/;
const INTERNAL_PATH = /^\/(?:[A-Za-z0-9\-._~%!$&'()*+,;=:@]+(?:\/[A-Za-z0-9\-._~%!$&'()*+,;=:@]+)*)?\/?$/;
const FRAGMENT = /^[A-Za-z0-9\-._~]+$/;
const EMAIL =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

export function isValidEmail(value: string): boolean {
  return value.length <= 254 && EMAIL.test(value);
}

export function checkHref(href: string): HrefCheck {
  if (href.length === 0) return { ok: false, reason: "The link is empty.", fix: "Provide a link target." };
  if (CONTROL_OR_SPACE.test(href) || href.includes("\\")) {
    return {
      ok: false,
      reason: "The link contains spaces, control characters or backslashes.",
      fix: 'Use a clean path such as "/games" or a full "https://" URL.',
    };
  }
  if (href.startsWith("#")) {
    return FRAGMENT.test(href.slice(1))
      ? { ok: true, kind: "fragment" }
      : { ok: false, reason: "Invalid in-page anchor.", fix: 'Use an anchor such as "#section-name".' };
  }
  if (href.startsWith("//")) {
    return {
      ok: false,
      reason: "Protocol-relative links (//host) are not allowed.",
      fix: 'Write the full URL starting with "https://".',
    };
  }
  if (href.startsWith("/")) {
    const [path = "", fragment] = splitFragment(href);
    if (path.split("/").some((segment) => segment === ".." || segment === ".")) {
      return { ok: false, reason: 'Paths may not contain "." or ".." segments.', fix: "Use the final path." };
    }
    if (path.includes("?")) {
      return { ok: false, reason: "Query strings are not allowed in internal links.", fix: "Remove the ?…" };
    }
    if (!INTERNAL_PATH.test(path)) {
      return { ok: false, reason: "Invalid internal path.", fix: 'Use a path such as "/games/blockmates".' };
    }
    if (fragment !== undefined && !FRAGMENT.test(fragment)) {
      return { ok: false, reason: "Invalid anchor after #.", fix: 'Use an anchor such as "#available".' };
    }
    return { ok: true, kind: "internal" };
  }

  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return {
      ok: false,
      reason: "Relative or malformed link.",
      fix: 'Internal links must start with "/" (e.g. "/about"); external links with "https://".',
    };
  }
  switch (url.protocol) {
    case "https:":
      if (url.username || url.password) {
        return {
          ok: false,
          reason: "URLs with embedded credentials are not allowed.",
          fix: "Remove user:pass@.",
        };
      }
      if (!url.hostname.includes(".")) {
        return { ok: false, reason: "The URL host is not a public domain.", fix: "Use a public https URL." };
      }
      return { ok: true, kind: "https" };
    case "mailto:": {
      const address = decodeURIComponent(url.pathname);
      return isValidEmail(address) && !url.search
        ? { ok: true, kind: "mailto" }
        : {
            ok: false,
            reason: "Invalid mailto: link.",
            fix: "Use mailto:name@zillneuron.com with one address.",
          };
    }
    case "http:":
      return { ok: false, reason: "Insecure http:// links are not allowed.", fix: 'Use "https://".' };
    default:
      return {
        ok: false,
        reason: `The "${url.protocol}" scheme is not allowed.`,
        fix: 'Only "/" paths, "#" anchors, "https://" and "mailto:" links are allowed.',
      };
  }
}

export function splitFragment(href: string): [string, string | undefined] {
  const index = href.indexOf("#");
  return index === -1 ? [href, undefined] : [href.slice(0, index), href.slice(index + 1)];
}

/** Normalized internal path without fragment or trailing slash ("/" stays "/"). */
export function internalPathOf(href: string): string {
  const [path = "/"] = splitFragment(href);
  return path.length > 1 ? path.replace(/\/+$/, "") : "/";
}

/**
 * Renderer-side guard (defense in depth): returns the href when safe,
 * otherwise an empty string so the link renders inert.
 */
export function safeHrefOrEmpty(href: string): string {
  return checkHref(href).ok ? href : "";
}

// ---------------------------------------------------------------------------
// Store links
// ---------------------------------------------------------------------------

/** Public store hosts accepted per platform. "web" and "other" accept any public https URL. */
export const STORE_HOSTS: Readonly<Record<string, readonly string[] | null>> = {
  android: ["play.google.com"],
  ios: ["apps.apple.com"],
  steam: ["store.steampowered.com"],
  windows: ["apps.microsoft.com", "store.steampowered.com"],
  web: null,
  other: null,
};

const TRACKING_PARAMS = /^(utm_|fbclid$|gclid$|msclkid$|referrer$|pcampaignid$|mt$|ct$|pt$|ign-)/i;
const ANDROID_PACKAGE = /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/;

/**
 * Structural validation of a public store URL for a platform. This checks the
 * official host and URL format only — it does not (and cannot, offline)
 * verify that the listing exists or belongs to ZillNeuron.
 */
export function checkStoreUrl(
  platform: string,
  href: string,
): { ok: true } | { ok: false; reason: string; fix: string } {
  const base = checkHref(href);
  if (!base.ok || base.kind !== "https") {
    return {
      ok: false,
      reason: "Store links must be full https:// URLs.",
      fix: "Copy the public listing URL from the store.",
    };
  }
  const url = new URL(href);
  const host = url.hostname.toLowerCase();
  if (url.port)
    return { ok: false, reason: "Store URLs may not contain a port.", fix: "Remove the :port part." };
  if (url.hash)
    return { ok: false, reason: "Store URLs may not contain a #fragment.", fix: "Remove the # part." };
  for (const key of url.searchParams.keys()) {
    if (TRACKING_PARAMS.test(key)) {
      return {
        ok: false,
        reason: `Tracking parameter "${key}" is not allowed in store links.`,
        fix: "Remove tracking parameters; use the plain listing URL.",
      };
    }
  }
  const hosts = STORE_HOSTS[platform];
  if (hosts && !hosts.includes(host)) {
    return {
      ok: false,
      reason: `This is not an official ${platform} store address (host "${host}").`,
      fix: `Use the public listing URL on ${hosts.join(" or ")}.`,
    };
  }
  const extraParams = (allowed: string[]) => [...url.searchParams.keys()].filter((k) => !allowed.includes(k));
  switch (host) {
    case "play.google.com": {
      const id = url.searchParams.get("id") ?? "";
      if (
        url.pathname !== "/store/apps/details" ||
        !ANDROID_PACKAGE.test(id) ||
        extraParams(["id", "hl", "gl"]).length > 0
      ) {
        return {
          ok: false,
          reason: "Not a Google Play listing URL.",
          fix: "Use https://play.google.com/store/apps/details?id=<package name> (optionally &hl=en).",
        };
      }
      return { ok: true };
    }
    case "apps.apple.com":
      if (!/^\/(?:[a-z]{2}\/)?app\/(?:[a-z0-9-]+\/)?id\d{6,12}$/.test(url.pathname) || url.search) {
        return {
          ok: false,
          reason: "Not an App Store listing URL.",
          fix: "Use https://apps.apple.com/<country>/app/<name>/id<number> without parameters.",
        };
      }
      return { ok: true };
    case "store.steampowered.com":
      if (!/^\/app\/\d+(?:\/[A-Za-z0-9_]+)?\/?$/.test(url.pathname) || url.search) {
        return {
          ok: false,
          reason: "Not a Steam store page URL.",
          fix: "Use https://store.steampowered.com/app/<id>/<name>/ without parameters.",
        };
      }
      return { ok: true };
    case "apps.microsoft.com":
      if (
        !/^\/(?:store\/)?detail\/(?:[a-z0-9-]+\/)?[A-Za-z0-9]{12}$/.test(url.pathname) ||
        extraParams(["hl", "gl"]).length > 0
      ) {
        return {
          ok: false,
          reason: "Not a Microsoft Store listing URL.",
          fix: "Use https://apps.microsoft.com/detail/<12-character product id>.",
        };
      }
      return { ok: true };
    default:
      return { ok: true };
  }
}

/**
 * Private or pre-release distribution links must never be published:
 * Play testing opt-in pages, TestFlight, Firebase App Distribution, etc.
 */
export function isPrivateTestingUrl(href: string): boolean {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return false;
  }
  const host = url.hostname.toLowerCase();
  const path = url.pathname.toLowerCase();
  return (
    host === "testflight.apple.com" ||
    host.endsWith("appdistribution.firebase.google.com") ||
    host === "appdistribution.firebase.dev" ||
    (host === "play.google.com" &&
      (path.startsWith("/apps/testing") || path.startsWith("/apps/internaltest"))) ||
    url.searchParams.has("token")
  );
}
