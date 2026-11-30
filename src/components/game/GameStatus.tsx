import { StatusBadge, type StatusTone } from "@/components/ui/StatusBadge";
import { publicStatus, type PublicGameStatus } from "@/lib/data/visibility";
import type { Game } from "@/types/content";

/**
 * Public status labels. "Available now" is used only while a released game has
 * an active store action; otherwise a released game reads "Released"
 * (see publicStatus in src/lib/data/visibility.ts).
 */
export const statusLabels: Record<PublicGameStatus, { label: string; tone: StatusTone }> = {
  "in-development": { label: "In development", tone: "info" },
  "coming-soon": { label: "Coming soon", tone: "accent" },
  alpha: { label: "Alpha testing", tone: "warning" },
  beta: { label: "Beta testing", tone: "warning" },
  available: { label: "Available now", tone: "success" },
  released: { label: "Released", tone: "neutral" },
  discontinued: { label: "Discontinued", tone: "neutral" },
};

type GameStatusProps = { className?: string } & (
  { game: Pick<Game, "lifecycle" | "platforms">; status?: never } | { status: PublicGameStatus; game?: never }
);

export function GameStatus({ className, ...props }: GameStatusProps) {
  const status = props.status ?? publicStatus(props.game);
  const { label, tone } = statusLabels[status];
  return <StatusBadge label={label} tone={tone} className={className} />;
}
