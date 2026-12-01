import Link from "next/link";
import { Section } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ArrowRightIcon } from "@/components/ui/icons";
import type { GameSubRoute } from "@/lib/config/routes";

export const resourceLabels: Record<GameSubRoute, string> = {
  support: "Player support",
  privacy: "Privacy Policy",
  terms: "Terms of Use",
  "delete-account": "Account deletion",
};

interface GameResourceLinksProps {
  shortName: string;
  /** Available permanent resources, from getGameResourceLinks(). */
  resources: readonly { sub: GameSubRoute; href: string; approved: boolean }[];
}

/**
 * Permanent per-game support and legal links. Always rendered on a game page
 * (not configurable by appearance settings or feature flags). A document that is
 * still a placeholder is labelled "In preparation", as in the company support hub,
 * so the page never implies a finished policy or an operational process.
 */
export function GameResourceLinks({ shortName, resources }: GameResourceLinksProps) {
  if (resources.length === 0) return null;
  return (
    <Section labelledBy="game-resources-heading" tone="secondary" spacing="compact">
      <SectionHeading
        id="game-resources-heading"
        title="Support & legal"
        description={`Help, policies and account options for ${shortName} players.`}
      />
      <ul className="mt-8 grid gap-3 sm:grid-cols-2">
        {resources.map((resource) => (
          <li key={resource.href}>
            <Link
              href={resource.href}
              className="group flex min-h-14 items-center justify-between gap-4 rounded-md border border-border-strong bg-surface px-5 py-3 text-body font-semibold text-text hover:bg-bg"
            >
              <span className="group-hover:underline group-hover:underline-offset-4">{`${shortName} ${resourceLabels[resource.sub]}`}</span>
              <span className="flex shrink-0 items-center gap-3">
                {resource.approved ? null : (
                  <span className="rounded-full border border-placeholder-border px-2.5 py-0.5 text-caption font-normal text-text-muted">
                    In preparation
                  </span>
                )}
                <ArrowRightIcon size={18} className="text-link" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
