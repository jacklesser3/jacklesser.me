"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { BookInfo } from "./booksData";
import type { ShelfMode } from "./scene/experience";

export interface HoverState {
  title: string;
  x: number;
  y: number;
}

export interface LoadProgress {
  loaded: number;
  failed: number;
  total: number;
}

interface ShelfUIProps {
  books: BookInfo[];
  activeIndex: number;
  mode: ShelfMode;
  selectedIndex: number | null;
  hover: HoverState | null;
  progress: LoadProgress;
  webglFailed: boolean;
  onStep(direction: -1 | 1): void;
  onSelectActive(): void;
  onClose(): void;
}

const serif = { fontFamily: "var(--font-cormorant), Georgia, serif" };
// Inline color because the site's global h1–h6 rule (unlayered CSS) beats utility classes.
const serifInk = { ...serif, color: "#2a2118" };
const sans = { fontFamily: "var(--font-inter), system-ui, sans-serif" };

export function ShelfUI({
  books,
  activeIndex,
  mode,
  selectedIndex,
  hover,
  progress,
  webglFailed,
  onStep,
  onSelectActive,
  onClose,
}: ShelfUIProps) {
  const selected = selectedIndex !== null ? books[selectedIndex] : null;
  const inspecting = mode === "inspecting";
  const browsing = mode === "browsing";
  const stillLoading = progress.total > 0 && progress.loaded + progress.failed < progress.total;

  const selectButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (!browsing && restoreFocus.current) closeButton.current?.focus({ preventScroll: true });
    if (browsing && restoreFocus.current) {
      selectButton.current?.focus({ preventScroll: true });
      restoreFocus.current = false;
    }
  }, [browsing]);

  if (webglFailed) {
    return (
      <div className="shelf-ui pointer-events-auto absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-4xl italic" style={serifInk}>
          The Shelf
        </h1>
        <p className="max-w-sm text-base text-[#2a2118]/85" style={sans}>
          This library is drawn in WebGL, which your browser couldn&apos;t start. You can still browse and open every volume.
        </p>
        <a href="#shelf-volumes" className="inline-flex min-h-11 items-center text-inherit underline" style={sans}>Browse all volumes</a>
      </div>
    );
  }

  return (
    <div className="shelf-ui pointer-events-none absolute inset-0" style={sans}>
      {/* Masthead */}
      <header className="absolute inset-x-0 top-0 flex flex-col items-center gap-2 px-5 pt-4 sm:pt-7">
        <Link
          href="/"
          className="pointer-events-auto inline-flex min-h-11 items-center self-start text-sm tracking-wide sm:absolute sm:left-8 sm:top-7"
        >
          ← jacklesser.me
        </Link>
        <div className="pointer-events-none text-center">
          <h1 className="text-2xl italic leading-none sm:text-3xl" style={serifInk}>
            The Shelf
          </h1>
          <p className="mt-1.5 text-sm text-[#2a2118]/85">
            Timeless Practice · {books.length} Volumes
          </p>
        </div>
        <a href="#shelf-volumes" className="pointer-events-auto inline-flex min-h-11 items-center bg-[#fbf7ee] px-3 text-sm text-[#2a2118] underline hover:text-[#68462a]">Browse all volumes</a>
      </header>

      {/* Hover tooltip */}
      {hover && browsing && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 w-[280px] max-w-[calc(100vw-32px)] whitespace-normal rounded-sm border border-[#2a2118]/10 bg-[#fbf7ee]/95 px-3 py-1.5 text-sm italic shadow-sm"
          style={{ ...serifInk, left: `clamp(156px, ${hover.x}px, calc(100% - 156px))`, top: Math.max(92, hover.y - 110), fontSize: 18, lineHeight: 1.3 }}
        >
          {hover.title}<span className="mt-1 block text-xs not-italic" style={sans}>{books.find(book => book.title === hover.title)?.context}</span>
        </div>
      )}

      {/* Bottom rail */}
      <footer className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 px-4 pb-5 sm:pb-7">
        {stillLoading && (
          <p className="text-sm tracking-wide text-[#2a2118]/85">
            Binding volumes · {progress.loaded + progress.failed} of {progress.total}
          </p>
        )}

        {selected && !browsing ? (
          <div
            className="pointer-events-auto w-full max-w-md max-h-[60svh] overflow-y-auto rounded-md border border-[#2a2118]/10 bg-[#fbf7ee] px-6 py-5 text-center shadow-[0_12px_40px_rgba(42,33,24,0.12)] backdrop-blur transition-opacity"
            role="group"
            aria-label={selected.title}
          >
            <p className="text-sm text-[#68462a]">
              {selected.kind} · Volume {String((selectedIndex ?? 0) + 1).padStart(2, "0")}
            </p>
            <h2 className="mt-2 text-2xl italic leading-tight sm:text-[1.7rem]" style={serifInk}>
              {selected.title}
            </h2>
            <p className="mt-2 text-base leading-relaxed text-[#2a2118]/85">
              {selected.context}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <a
                href={selected.href}
                target={selected.href.startsWith("http") ? "_blank" : undefined}
                rel={selected.href.startsWith("http") ? "noopener noreferrer" : undefined}
                className="shelf-read-link inline-flex min-h-11 items-center text-base font-medium underline underline-offset-4"
              >
                {selected.kind === "Essay" ? "Read the essay" : "Open the episode"} →
              </a>
              <button
                type="button"
                ref={closeButton}
                onClick={onClose}
                className="min-h-11 cursor-pointer px-2 text-base underline"
              >
                Return to shelf
              </button>
            </div>
            {inspecting && (
              <p className="mt-3 text-sm text-[#2a2118]/85">
                Drag to orbit · Scroll to zoom · Two-finger drag to pan · Esc to return
              </p>
            )}
          </div>
        ) : (
          <div className="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-xl bg-[#fbf7ee] p-2 shadow-sm">
            <span className="sr-only" role="status">{books[activeIndex]?.title}</span>
            <button type="button" onClick={() => onStep(-1)} aria-label="Previous volume" className="min-h-11 min-w-11 cursor-pointer text-xl">‹</button>
            <button
              type="button"
              ref={selectButton}
              onClick={() => {
                restoreFocus.current = true;
                onSelectActive();
              }}
              className="min-h-11 min-w-0 flex-1 cursor-pointer text-sm underline underline-offset-4"
            >
              Open {books[activeIndex]?.title}
            </button>
            <button type="button" onClick={() => onStep(1)} aria-label="Next volume" className="min-h-11 min-w-11 cursor-pointer text-xl">›</button>
          </div>
        )}

        {browsing && (
          <p className="rounded bg-[#fbf7ee] px-2 text-center text-sm text-[#2a2118]/85">
            Drag to browse or use the volume controls
          </p>
        )}
      </footer>
    </div>
  );
}
