import Link from "next/link";
import { Section } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ArrowRightIcon } from "@/components/ui/icons";
import type { GameSubRoute } from "@/lib/config/routes";

const resourceLabels: Record<GameSubRoute, string> = {
  support: "Player support",
  privacy: "Privacy Policy",
  terms: "Terms of Use",
  "delete-account": "Account deletion",
};

interface GameResourceLinksProps {
  shortName: string;
  /** Available permanent resources, from getGameResourceLinks(). */
  resources: readonly { sub: GameSubRoute; href: string }[];
}

/**
 * Permanent per-game support and legal links. Always rendered on a game page
 * (not configurable by appearance settings or feature flags).
 */
export function GameResourceLinks({ shortName, resources }: GameResourceLinksProps) {
  if (resources.length === 0) return null;
  return (
    <Section labelledBy="game-resources-heading" tone="secondary">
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
              className="flex min-h-14 items-center justify-between gap-4 rounded-md border-2 border-border-strong bg-surface px-5 py-3 text-body font-semibold text-text hover:bg-bg"
            >
              {`${shortName} ${resourceLabels[resource.sub]}`}
              <ArrowRightIcon size={18} />
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
