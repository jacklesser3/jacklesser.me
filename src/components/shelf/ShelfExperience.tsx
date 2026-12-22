"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BOOKS } from "./booksData";
import { BOOK_MODEL_URLS } from "./registry";
import type { ShelfController, ShelfMode } from "./scene/experience";
import { ShelfUI, type HoverState, type LoadProgress } from "./ShelfUI";

export default function ShelfExperience() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controllerRef = useRef<ShelfController | null>(null);

  const [openingAngle, setOpeningAngle] = useState<number | null>(null);
  function openReader(angle: number | null) {
    controllerRef.current?.setReading(angle);
    setOpeningAngle(angle);
  }
  const [activeIndex, setActiveIndex] = useState(9);
  const [mode, setMode] = useState<ShelfMode>("browsing");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hover, setHover] = useState<HoverState | null>(null);
  const [progress, setProgress] = useState<LoadProgress>({ loaded: 0, failed: 0, total: 0 });
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let cancelled = false;
    let controller: ShelfController | null = null;
    let observer: ResizeObserver | null = null;

    // Three.js is imported lazily so it never runs during prerender.
    import("./scene/experience")
      .then(({ createShelfExperience }) => {
        if (cancelled) return;
        controller = createShelfExperience(canvas, BOOKS, BOOK_MODEL_URLS, {
          onRead: openReader,
          onActiveIndex: setActiveIndex,
          onMode: (nextMode, bookIndex) => {
            if (nextMode === "returning") setOpeningAngle(null);
            setMode(nextMode);
            setSelectedIndex(bookIndex);
            if (nextMode !== "browsing") setHover(null);
          },
          onHover: (book, clientX, clientY) => {
            setHover(book ? { title: book.title, x: clientX, y: clientY } : null);
          },
          onLoadProgress: (loaded, failed, total) => setProgress({ loaded, failed, total }),
        });
        controllerRef.current = controller;
        controller.setSize(container.clientWidth, container.clientHeight);

        observer = new ResizeObserver(() => {
          controller?.setSize(container.clientWidth, container.clientHeight);
        });
        observer.observe(container);
      })
      .catch(() => {
        if (!cancelled) setWebglFailed(true);
      });

    return () => {
      cancelled = true;
      observer?.disconnect();
      controller?.dispose();
      controllerRef.current = null;
    };
  }, []);

  return (
    <div>
      <div
        ref={containerRef}
        className="shelf-library relative h-svh min-h-[36rem] overflow-hidden motion-reduce:hidden"
      >
        <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />
        <ShelfUI
          openingAngle={openingAngle}
          onRead={openReader}
          books={BOOKS}
          activeIndex={activeIndex}
          mode={mode}
          selectedIndex={selectedIndex}
          hover={hover}
          progress={progress}
          webglFailed={webglFailed}
          onStep={(direction) => controllerRef.current?.step(direction)}
          onSelectActive={(index) => controllerRef.current?.select(index)}
          onClose={() => controllerRef.current?.deselect()}
        />
      </div>
      <section id="shelf-volumes" tabIndex={-1} className="shelf-index">
        <Link href="/" className="mb-4 inline-flex min-h-11 items-center text-inherit underline motion-safe:hidden">← jacklesser.me</Link>
        <h1 className="text-4xl motion-safe:hidden">The Shelf</h1>
        <div className="shelf-index-heading">
          <h2>Volume index<span>.</span></h2>
          <Link href="/timeless">Timeless ↗</Link>
        </div>
        <ol>
          {BOOKS.map((book, i) => (
            <li key={book.id}>
              <small>{String(i + 1).padStart(2, "0")} / {book.kind}</small>
              <a href={book.href}>{book.title} <span>↗</span></a>
              <p>{book.context}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
