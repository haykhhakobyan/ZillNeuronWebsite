/** Join class names, skipping falsy values. Avoids a runtime dependency. */
export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
