"use client";

import { BookReader } from "./BookReader";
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
  openingAngle: number | null;
  onRead(angle: number | null): void;
  books: BookInfo[];
  activeIndex: number;
  mode: ShelfMode;
  selectedIndex: number | null;
  hover: HoverState | null;
  progress: LoadProgress;
  webglFailed: boolean;
  onStep(direction: -1 | 1): void;
  onSelectActive(index: number): void;
  onClose(): void;
}

const serif = { fontFamily: "var(--font-cormorant), Georgia, serif" };
// Inline color because the site's global h1–h6 rule (unlayered CSS) beats utility classes.
const serifInk = { ...serif, color: "var(--color-text-primary)" };
const sans = { fontFamily: "var(--font-inter), system-ui, sans-serif" };

export function ShelfUI({
  openingAngle,
  onRead,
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
    if (!browsing && openingAngle === null) {
      restoreFocus.current = true;
      closeButton.current?.focus({ preventScroll: true });
    }
    if (browsing && restoreFocus.current) {
      selectButton.current?.focus({ preventScroll: true });
      restoreFocus.current = false;
    }
  }, [browsing, openingAngle]);

  if (webglFailed) {
    return (
      <div className="shelf-ui pointer-events-auto absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-4xl italic" style={serifInk}>
          The Shelf
        </h1>
        <p className="max-w-sm text-base text-stone-300" style={sans}>
          This library is drawn in WebGL, which your browser couldn&apos;t start. You can still browse and open every volume.
        </p>
        <a href="#shelf-volumes" className="inline-flex min-h-11 items-center text-inherit underline" style={sans}>Browse all volumes</a>
      </div>
    );
  }

  const book = selected ?? books.find(item => item.title === hover?.title) ?? books[activeIndex];
  const index = books.indexOf(book);
  const number = String(index + 1).padStart(2, "0");

  return (
    <div className="shelf-ui shelf-stage" data-mode={mode}>
      <header>
        {browsing ? <Link className="shelf-brand" href="/">Jack Lesser<span>.</span></Link> :
          <button ref={closeButton} onClick={onClose}>← Back to shelf</button>}
        <h1>The Shelf<span>.</span></h1>
        <div><Link href="/timeless">Timeless</Link><a href="#shelf-volumes">Index ↓</a></div>
      </header>
      <section className={selected ? "shelf-detail" : "shelf-caption"}>
        <div aria-live="polite">
          <small>{book.kind} · Vol. {number}</small>
          <h2>{book.title}</h2>
          {selected && <p>{book.context}</p>}
          {selected?.source && <small className="shelf-source">{selected.source.show}</small>}
        </div>
        {selected ? (
          <button className="shelf-action" disabled={!inspecting} onClick={() => onRead(0)}>
            Open book →
          </button>
        ) : (
          <button className="shelf-action" ref={selectButton} onClick={() => onSelectActive(index)}>View volume →</button>
        )}
        <nav aria-label="Volume navigation">
          <button aria-label={selected ? "Return to shelf" : "Previous volume"} disabled={selected ? !inspecting : !index} onClick={selected ? onClose : () => onStep(-1)}>←</button>
          {number} / {books.length}
          <button aria-label="Next volume" disabled={index === books.length - 1 || (!browsing && !inspecting)} onClick={() => onStep(1)}>→</button>
        </nav>
        {selected && <aside>Drag beside the book to rotate · Pinch or scroll to zoom</aside>}
      </section>
      {inspecting && <div className="cover-hint">Swipe left, tap the cover or press →</div>}
      {openingAngle !== null && selected && <BookReader book={selected} showCover={() => onRead(null)} close={onClose} />}
      {stillLoading && <progress aria-label="Loading volumes" value={progress.loaded + progress.failed} max={progress.total} />}
    </div>
  );
}
