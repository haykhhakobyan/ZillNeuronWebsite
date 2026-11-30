/**
 * Tiny parser for CSS custom properties declared directly inside a selector
 * block. Used by the contrast unit tests and the development-only design
 * system page so both check the REAL token files, not a copy of them.
 */

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Returns { "--name": "value" } for the first `selector { … }` block in `css`. */
export function parseCustomProperties(css: string, selector: string): Record<string, string> {
  const block = new RegExp(`(^|\\n)\\s*${escapeRegExp(selector)}\\s*\\{([^}]*)\\}`).exec(css);
  const body = block?.[2] ?? "";
  const result: Record<string, string> = {};
  for (const match of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    const [, name, value] = match;
    if (name && value) result[name] = value.trim();
  }
  return result;
}

/** Resolves `var(--x)` references (one level deep is enough for our tokens). */
export function resolveToken(
  name: string,
  own: Record<string, string>,
  fallback: Record<string, string> = {},
): string | undefined {
  const raw = own[name] ?? fallback[name];
  if (!raw) return undefined;
  const ref = /^var\((--[\w-]+)\)$/.exec(raw);
  return ref?.[1] ? resolveToken(ref[1], own, fallback) : raw;
}
