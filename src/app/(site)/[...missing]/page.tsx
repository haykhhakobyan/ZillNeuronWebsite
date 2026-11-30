import { notFound } from "next/navigation";

/**
 * Catch-all for unmatched URLs so they render the branded (site) 404 page with
 * a 404 status. More specific routes always win — including any route added
 * later — so this does not intercept them.
 * (Avoids Next.js's experimental global-not-found.)
 */
export default function CatchAllNotFound(): never {
  notFound();
}
