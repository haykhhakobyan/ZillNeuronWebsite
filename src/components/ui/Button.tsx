import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cx } from "@/lib/utilities/cx";

export type ButtonVariant = "primary" | "secondary";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-6 py-2.5 text-button " +
  "transition-colors duration-150 ease-standard select-none";

const variants: Record<ButtonVariant, string> = {
  // Dark label on teal (8.55:1). Never white text on Electric Teal.
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  secondary:
    "border border-accent text-link hover:bg-[color-mix(in_srgb,var(--zn-color-accent)_12%,transparent)]",
};

const disabledStyle =
  "disabled:cursor-not-allowed disabled:border-transparent disabled:bg-disabled-bg disabled:text-disabled-text";

interface ButtonLinkProps extends Omit<ComponentPropsWithoutRef<typeof Link>, "className"> {
  variant?: ButtonVariant;
  className?: string;
  children: ReactNode;
}

/** A link styled as a button (navigation). */
export function ButtonLink({ variant = "primary", className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={cx(base, variants[variant], className)} {...rest}>
      {children}
    </Link>
  );
}

interface ButtonProps extends ComponentPropsWithoutRef<"button"> {
  variant?: ButtonVariant;
}

/** A real <button> (actions). Defaults to type="button". */
export function Button({ variant = "primary", className, type = "button", ...rest }: ButtonProps) {
  return <button type={type} className={cx(base, variants[variant], disabledStyle, className)} {...rest} />;
}
