import { Container } from "@/components/layout/Container";
import { ButtonLink } from "@/components/ui/Button";
import { TextLink } from "@/components/ui/TextLink";

/** 404 page for the public site (unknown routes and unknown/unpublished game slugs). */
export default function NotFound() {
  return (
    <Container size="reading" className="section-y">
      <p className="text-eyebrow uppercase text-link">Error 404</p>
      <h1 className="mt-4 text-h1">Page not found</h1>
      <p className="mt-5 text-body-lg text-text-secondary">
        The page you are looking for does not exist or is no longer available.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-6">
        <ButtonLink href="/">Go to the homepage</ButtonLink>
        <TextLink href="/games">Browse games</TextLink>
      </div>
    </Container>
  );
}
