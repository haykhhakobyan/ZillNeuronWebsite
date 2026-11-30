import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getGameShell } from "@/lib/data/games";
import { themeAttributes } from "@/themes/presets";

/**
 * Game content area. Applies the game's theme preset to this wrapper only —
 * the shared ZillNeuron header and footer stay corporate.
 *
 * Resolves only the minimal game shell, which exists whenever the game has ANY
 * public URL. It deliberately does not require the promotional page to be
 * published: legal and support sub-routes stay available when the game page
 * is unpublished (each page decides its own availability).
 */
export default async function GameLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const shell = await getGameShell(slug);
  if (!shell) notFound();

  return (
    <div {...themeAttributes(shell.themePreset)} data-game={shell.internalId} className="min-h-full">
      {children}
    </div>
  );
}
