import type { ReactNode } from "react";
import { Container } from "@/components/layout/Container";

interface ReadingLayoutProps {
  eyebrow?: string;
  title: string;
  /** e.g. effective/updated dates for approved legal documents. */
  meta?: ReactNode;
  children: ReactNode;
}

/** Narrow (~720px) layout for legal and long-form reading content. */
export function ReadingLayout({ eyebrow, title, meta, children }: ReadingLayoutProps) {
  return (
    <div className="section-y">
      <Container size="reading">
        {eyebrow ? <p className="mb-3 text-eyebrow uppercase text-text-muted">{eyebrow}</p> : null}
        <h1 className="text-h1">{title}</h1>
        {meta ? <div className="mt-4 text-body-sm text-text-muted">{meta}</div> : null}
        <div className="mt-10 space-y-6 text-body-lg text-text-secondary">{children}</div>
      </Container>
    </div>
  );
}
