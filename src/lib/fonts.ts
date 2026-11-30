/**
 * Locally served fonts (next/font/local). No runtime requests to third-party
 * font services. All files are SIL Open Font License 1.1 (commercial web use
 * permitted); licence texts sit next to each font in src/styles/fonts/.
 *
 * PROVISIONAL pairing for owner review: Sora (headings) + Inter (body).
 * Space Grotesk and Manrope are loaded only by the design-system review page
 * for side-by-side comparison. The logo wordmark is an image asset and is not
 * affected by these choices.
 */
import localFont from "next/font/local";

export const sora = localFont({
  src: "../styles/fonts/sora/sora-latin-wght-normal.woff2",
  variable: "--font-sora",
  weight: "100 800",
  display: "swap",
});

export const inter = localFont({
  src: "../styles/fonts/inter/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

export const spaceGrotesk = localFont({
  src: "../styles/fonts/space-grotesk/space-grotesk-latin-wght-normal.woff2",
  variable: "--font-space-grotesk",
  weight: "300 700",
  display: "swap",
  preload: false,
});

export const manrope = localFont({
  src: "../styles/fonts/manrope/manrope-latin-wght-normal.woff2",
  variable: "--font-manrope",
  weight: "200 800",
  display: "swap",
  preload: false,
});
