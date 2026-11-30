import { Section } from "@/components/layout/Section";
import { ResponsiveImage } from "@/components/ui/ResponsiveImage";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { MediaAsset } from "@/types/content";

interface ScreenshotGalleryProps {
  gameName: string;
  screenshots: readonly (MediaAsset | null)[];
  /** Portrait phone screenshots by default. */
  aspectRatio?: string;
}

/**
 * Static, responsive screenshot grid (W02). Lightbox/carousel interactions are
 * intentionally not implemented until real screenshots exist and are needed.
 */
export function ScreenshotGallery({
  gameName,
  screenshots,
  aspectRatio = "9 / 19.5",
}: ScreenshotGalleryProps) {
  if (screenshots.length === 0) return null;
  return (
    <Section labelledBy="screenshots-heading">
      <SectionHeading id="screenshots-heading" title="Screenshots" />
      <ul className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
        {screenshots.map((shot, index) => (
          <li key={shot?.src ?? `placeholder-${index}`}>
            <ResponsiveImage
              asset={shot}
              placeholderLabel={`${gameName} screenshot ${index + 1}`}
              aspectRatio={aspectRatio}
              sizes="(min-width: 768px) 22vw, 45vw"
            />
          </li>
        ))}
      </ul>
    </Section>
  );
}
