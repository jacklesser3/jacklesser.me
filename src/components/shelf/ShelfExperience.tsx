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
          onActiveIndex: setActiveIndex,
          onMode: (nextMode, bookIndex) => {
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
    <div className="bg-[#f5efe3] text-[#2a2118]">
      <div
        ref={containerRef}
        className="relative h-svh min-h-[36rem] overflow-hidden motion-reduce:hidden"
      >
        <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />
        <ShelfUI
          books={BOOKS}
          activeIndex={activeIndex}
          mode={mode}
          selectedIndex={selectedIndex}
          hover={hover}
          progress={progress}
          webglFailed={webglFailed}
          onStep={(direction) => controllerRef.current?.step(direction)}
          onSelectActive={() => controllerRef.current?.select(activeIndex)}
          onClose={() => controllerRef.current?.deselect()}
        />
      </div>
      <section id="shelf-volumes" tabIndex={-1} className="mx-auto max-w-3xl px-6 py-10">
        <Link href="/" className="mb-4 inline-flex min-h-11 items-center text-inherit underline motion-safe:hidden">← jacklesser.me</Link>
        <h1 className="text-4xl motion-safe:hidden" style={{ color: "#2a2118" }}>The Shelf</h1>
        <h2 className="text-3xl" style={{ color: "#2a2118" }}>Browse all volumes</h2>
        <ul className="mt-4 divide-y divide-[#2a2118]/20">
          {BOOKS.map(book => (
            <li key={book.id} className="py-3">
              <a href={book.href} className="inline-flex min-h-11 items-center font-medium text-inherit underline underline-offset-4 hover:text-[#68462a]">{book.title}</a>
              <p>{book.context}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
