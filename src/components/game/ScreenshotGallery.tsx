"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Section } from "@/components/layout/Section";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from "@/components/ui/icons";
import { ResponsiveImage } from "@/components/ui/ResponsiveImage";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { assetRatio } from "@/lib/utilities/media";
import type { MediaAsset } from "@/types/content";

interface ScreenshotGalleryProps {
  gameName: string;
  /** In content order. `null` entries are labelled placeholder frames (development only). */
  screenshots: readonly (MediaAsset | null)[];
}

const navButton =
  "inline-flex size-11 items-center justify-center rounded-full border border-border-strong bg-surface text-text transition-colors duration-150 hover:bg-bg disabled:cursor-not-allowed disabled:opacity-40";

const viewerButton =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-[rgb(255_255_255/0.7)] text-[#ffffff] hover:bg-[rgb(255_255_255/0.12)]";

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Authentic screenshot gallery (W06).
 *
 * - A contained horizontal strip (scroll-snap; about four frames on wide desktop, two and
 *   a half on tablets, one and a half on phones). The page itself never scrolls sideways.
 * - Previous/next buttons scroll one view; touch, trackpad and keyboard scrolling work too.
 *   No autoplay.
 * - Each frame keeps the file's own aspect ratio (complete capture, never cropped).
 * - Selecting a frame opens a native modal <dialog> viewer: Escape closes, arrow keys and
 *   buttons step through, focus returns to the frame that opened it.
 * - Below-the-fold frames are lazy-loaded (next/image default); the viewer loads only the
 *   image it shows.
 */
export function ScreenshotGallery({ gameName, screenshots }: ScreenshotGalleryProps) {
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const [current, setCurrent] = useState<number | null>(null);

  const shots = screenshots.filter((s): s is MediaAsset => s !== null);
  const total = screenshots.length;

  const updateEdges = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const max = list.scrollWidth - list.clientWidth;
    setEdges({ start: list.scrollLeft <= 4, end: list.scrollLeft >= max - 4 });
  }, []);

  useEffect(() => {
    updateEdges();
    window.addEventListener("resize", updateEdges);
    return () => window.removeEventListener("resize", updateEdges);
  }, [updateEdges]);

  // Keep the page behind the open viewer from scrolling.
  const viewerOpen = current !== null;
  useEffect(() => {
    if (!viewerOpen) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, [viewerOpen]);

  const scrollByView = (direction: 1 | -1) => {
    const list = listRef.current;
    if (!list) return;
    list.scrollBy({
      left: direction * list.clientWidth * 0.9,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  const open = (index: number, opener: HTMLButtonElement) => {
    openerRef.current = opener;
    setCurrent(index);
    dialogRef.current?.showModal();
  };

  const close = () => dialogRef.current?.close();

  const onDialogClose = () => {
    setCurrent(null);
    const opener = openerRef.current;
    if (opener) {
      opener.focus();
      opener.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  };

  const step = (delta: 1 | -1) =>
    setCurrent((index) => (index === null ? null : (index + delta + shots.length) % shots.length));

  if (total === 0) return null;
  const shown = current === null ? null : shots[current];

  return (
    <Section labelledBy="screenshots-heading" spacing="compact">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading id="screenshots-heading" title="Screenshots" />
        <div className="flex gap-2">
          <button
            type="button"
            className={navButton}
            aria-controls={listId}
            aria-label="Previous screenshots"
            disabled={edges.start}
            onClick={() => scrollByView(-1)}
          >
            <ChevronLeftIcon />
          </button>
          <button
            type="button"
            className={navButton}
            aria-controls={listId}
            aria-label="Next screenshots"
            disabled={edges.end}
            onClick={() => scrollByView(1)}
          >
            <ChevronRightIcon />
          </button>
        </div>
      </div>

      <ul
        id={listId}
        ref={listRef}
        onScroll={updateEdges}
        aria-label={`${gameName} screenshots`}
        className="relative -mx-2 mt-8 flex scroll-px-2 snap-x snap-mandatory gap-4 overflow-x-auto px-2 pt-1 pb-4 sm:gap-6"
        data-testid="screenshot-strip"
      >
        {screenshots.map((shot, index) => (
          <li
            key={shot?.src ?? `placeholder-${index}`}
            className="w-[62%] shrink-0 snap-start sm:w-[38%] lg:w-[calc((100%-4.5rem)/4)]"
          >
            {shot ? (
              <button
                type="button"
                className="relative block w-full cursor-zoom-in rounded-lg transition-transform duration-150 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0"
                onClick={(event) => open(shots.indexOf(shot), event.currentTarget)}
                data-testid="screenshot-open"
              >
                <span className="sr-only">{`Enlarge screenshot ${index + 1} of ${total}: `}</span>
                <ResponsiveImage
                  asset={shot}
                  placeholderLabel=""
                  aspectRatio={assetRatio(shot)}
                  sizes="(min-width: 1024px) 16rem, (min-width: 640px) 38vw, 62vw"
                  fit="contain"
                  className="border border-border shadow-sm"
                />
              </button>
            ) : (
              <ResponsiveImage
                asset={null}
                placeholderLabel={`${gameName} screenshot ${index + 1}`}
                aspectRatio="9 / 16"
                sizes="16rem"
              />
            )}
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        onClose={onDialogClose}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") step(1);
          if (event.key === "ArrowLeft") step(-1);
        }}
        onClick={(event) => {
          // A click on the dark area around the image closes the viewer.
          const target = event.target as HTMLElement;
          if (target === event.currentTarget || target.dataset.viewerBackdrop === "true") close();
        }}
        aria-label={`${gameName} screenshot viewer`}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-[rgb(20_16_12/0.97)] p-0 text-[#ffffff] backdrop:bg-transparent"
        data-testid="screenshot-viewer"
      >
        {shown && current !== null ? (
          <div
            data-viewer-backdrop="true"
            className="flex h-full w-full flex-col items-center justify-between gap-3 px-4 py-3 sm:py-5"
          >
            <div data-viewer-backdrop="true" className="flex w-full max-w-3xl justify-end">
              <button
                type="button"
                onClick={close}
                autoFocus
                className={viewerButton}
                aria-label="Close screenshot viewer"
              >
                <CloseIcon />
              </button>
            </div>
            <figure className="flex min-h-0 flex-col items-center gap-3">
              <Image
                key={shown.src}
                src={shown.src}
                alt={shown.alt}
                width={shown.width}
                height={shown.height}
                sizes="(min-width: 768px) 28rem, 90vw"
                loading="eager"
                className="h-auto max-h-[calc(100dvh-12rem)] w-auto max-w-[calc(100vw-2rem)] rounded-lg"
                data-testid="viewer-image"
              />
              <figcaption className="max-w-xl text-center text-body-sm text-[rgb(255_255_255/0.9)]">
                {shown.alt}
              </figcaption>
            </figure>
            <div data-viewer-backdrop="true" className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => step(-1)}
                className={viewerButton}
                aria-label="Previous screenshot"
              >
                <ChevronLeftIcon />
              </button>
              <p className="min-w-24 text-center text-body-sm" aria-live="polite">
                {`${current + 1} of ${shots.length}`}
              </p>
              <button
                type="button"
                onClick={() => step(1)}
                className={viewerButton}
                aria-label="Next screenshot"
              >
                <ChevronRightIcon />
              </button>
            </div>
          </div>
        ) : null}
      </dialog>
    </Section>
  );
}
