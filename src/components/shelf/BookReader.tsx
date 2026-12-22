"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { BookInfo } from "./booksData";
import { BookVideo, bookVideos } from "./BookVideo";
import { PageTurn, type DragMotion } from "./PageTurn";
import "./reader.css";


// Find the printed column containing a character, independent of the current
// page translation and of the scale animation while the book is opening.
function columnAt(columns: HTMLElement, node: Text, offset: number) {
  const range = document.createRange();
  range.setStart(node, offset);
  range.setEnd(node, offset + 1);
  const rect = columns.getBoundingClientRect();
  return Math.floor((range.getBoundingClientRect().left - rect.left + 1) / rect.width);
}

function firstPassage(columns: HTMLElement, column: number) {
  if (!column) return null;
  for (const paragraph of columns.querySelectorAll("p,h3")) {
    const node = paragraph.firstChild;
    if (!(node instanceof Text) || !node.length) continue;
    let low = 0;
    let high = node.length - 1;
    if (columnAt(columns, node, high) < column) continue;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (columnAt(columns, node, mid) < column) low = mid + 1;
      else high = mid;
    }
    return { node, offset: low };
  }
  return null;
}

export function BookReader({ book, showCover, close }: { book: BookInfo; showCover: () => void; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const sample = useRef<HTMLDivElement>(null);

  const [watching, setWatching] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const ownsFullscreen = useRef(false);
  const bookmark = useRef<ReturnType<typeof firstPassage>>(null);
  const touch = useRef(0);
  const [text, setText] = useState("");
  const [error, setError] = useState(false);
  const [page, setPage] = useState(0);
  const [count, setCount] = useState(1);
  const [turn, setTurn] = useState<{ direction: 1 | -1; drag?: DragMotion } | null>(null);
  const syncRef = useRef<(() => void) | null>(null);
  const grab = useRef<{
    id: number; x: number; y: number; width: number; direction: 1 | -1;
    moved: boolean; motion: DragMotion;
  } | null>(null);
  const [spread, setSpread] = useState(2);

  const finishTurn = useCallback((commit: boolean) => {
    if (commit && turn) {
      const next = page + turn.direction * spread;
      if (sample.current) bookmark.current = firstPassage(sample.current, next);
      setPage(next);
    }
    setTurn(null);
  }, [turn, page, spread]);

  function exitFull() {
    setExpanded(false);
    if (ownsFullscreen.current && document.fullscreenElement) void document.exitFullscreen();
    ownsFullscreen.current = false;
  }

  async function expand() {
    setExpanded(true);
    if (!document.fullscreenEnabled || document.fullscreenElement) return;
    try {
      await document.documentElement.requestFullscreen();
      ownsFullscreen.current = true;
    } catch {
      // A viewport-sized reader also works in embedded browsers.
    }
  }

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const sync = () => {
      if (!document.fullscreenElement && ownsFullscreen.current) {
        ownsFullscreen.current = false;
        setExpanded(false);
      }
    };
    document.addEventListener("fullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      if (ownsFullscreen.current && document.fullscreenElement) void document.exitFullscreen();
      el.close();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/shelf-text/' + book.id + '.txt', { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error();
        return response.text();
      })
      .then(setText)
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [book.id]);

  useLayoutEffect(() => {
    const el = sample.current;
    if (!el || !text) return;
    const measure = () => {

      const spread = window.matchMedia("(min-width: 800px)").matches ? 2 : 1;
      setSpread(spread);
      const count = Math.max(1, Math.round(el.scrollWidth / el.clientWidth));
      setCount(count);
      const mark = bookmark.current;
      const column = mark ? columnAt(el, mark.node, mark.offset) : 0;
      setPage(Math.floor(Math.max(0, Math.min(column, count - 1)) / spread) * spread);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text]);

  const flip = (direction: 1 | -1) => {
    if (turn || watching) return;
    if (direction === -1 && page === 0) {
      showCover();
      return;
    }
    if (page + direction * spread >= count) return;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTurn({ direction });
      return;
    }
    const next = page + direction * spread;
    if (sample.current) bookmark.current = firstPassage(sample.current, next);
    setPage(next);
  };

  function startGrab(event: PointerEvent<HTMLDivElement>, direction: 1 | -1) {
    if (!event.isPrimary || event.button !== 0 || turn) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const width = event.currentTarget.parentElement!.getBoundingClientRect().width;
    grab.current = {
      id: event.pointerId, x: event.clientX, y: event.clientY, width, direction,
      moved: false, motion: { progress: 0, lift: 0 },
    };
  }

  function moveGrab(event: PointerEvent<HTMLDivElement>) {
    const active = grab.current;
    if (!active || active.id !== event.pointerId) return;
    const { x, y, direction, motion, width } = active;
    const distance = (x - event.clientX) * direction;
    if (!active.moved) {
      if (Math.hypot(distance, y - event.clientY) < 5) return;
      active.moved = true;
      setTurn({ direction, drag: motion });
    }
    motion.progress = Math.min(1, Math.max(0, distance / width));
    const lift = Math.max(-32, Math.min(32, event.clientY - y));
    motion.lift = lift * (direction === -1 && spread === 2 ? -1 : 1);
    syncRef.current?.();
  }

  function endGrab(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const active = grab.current;
    if (!active || active.id !== event.pointerId) return;
    if (!cancelled) moveGrab(event);
    grab.current = null;
    if (!active.moved) {
      if (!cancelled) flip(active.direction);
      return;
    }
    active.motion.released = !cancelled && active.motion.progress > .5;
    syncRef.current?.();
  }

  // Only the underlying side changes until the leaf lands.
  const direction = turn?.direction;
  const left = direction === -1 && spread === 2 ? page - 2
    : direction === 1 && spread === 1 ? page + 1 : page;
  const right = direction === 1 ? page + 3 : page + 1;

  const content = text.split("\n\n").map((block, i) => block.startsWith("# ")
    ? <h3 key={i}>{block.slice(2)}</h3> : <p key={i}>{block}</p>);

  function sheet(n: number, measure = false) {
    // Only the visible inside cover is interactive. The curl uses decorative copies.
    const playable = measure && n === 0 && !turn && bookVideos[book.id];
    const art = { backgroundImage: 'url(' + book.cover + ')' };
    return <div className="reader-sheet" aria-hidden={playable ? undefined : true}>
      <small>{n % 2 ? book.title : "Timeless Practice"}</small>
      <div className="reader-window">
        <div className="reader-columns" ref={measure ? sample : undefined}
          style={{ transform: 'translateX(-' + n * 100 + '%)' }}>
          <div className="reader-frontispiece">
            <strong>{book.title}</strong>
            {playable ? (
              <button className="cover-play" type="button" style={art}
                aria-label={`Play ${playable[0][1]} — ${book.title} on YouTube`}
                onTouchStart={e => e.stopPropagation()}
                onTouchEnd={e => e.stopPropagation()}
                onClick={e => { e.stopPropagation(); setWatching(true); }}>
                <svg viewBox="0 0 48 34" width="46" aria-hidden="true">
                  <rect width="48" height="34" rx="8" fill="#e00" />
                  <path d="M20 9L33 17L20 25Z" fill="white" />
                </svg>
              </button>
            ) : book.cover && <div role="img" aria-label={book.title} style={art} />}
            {book.source && <span>{book.source.speaker}<br />{book.source.show}</span>}
            <em>{book.source ? "Reflection by Jack Lesser" : "Jack Lesser"}</em>
          </div>
          <div className="reader-prose" aria-hidden="true">{content}</div>
        </div>
      </div>
      <span>{n < count ? n + 1 : "✦"}</span>
    </div>;
  }

  return (
    <dialog ref={dialog} className="book-reader" data-expanded={expanded} aria-label={book.title}
      style={{ "--cloth": book.cloth, "--foil": book.foil } as CSSProperties}
      onClick={e => {
        if (!(e.target as Element).closest(".reader-book,button")) close();
      }}
      onCancel={e => { e.preventDefault(); if (expanded) exitFull(); else close(); }} onKeyDown={e => {
        e.stopPropagation();
        if (e.key === "ArrowRight") flip(1);
        if (e.key === "ArrowLeft") flip(-1);
      }}>
      <header>

        <button onClick={expanded ? exitFull : expand}>{expanded ? "Exit full screen" : "Go full screen ↗"}</button>
        <button onClick={close}>Back to shelf ×</button>
      </header>
      {error ? <p>Couldn’t load this volume. Close the book and try again.</p> :
        !text ? <p>Opening book…</p> :
        <div className="reader-book" data-turning={!!turn}
          onTouchStart={e => { touch.current = e.touches[0].clientX; }}
          onTouchEnd={e => {
            const dx = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(dx) > 45) flip(dx < 0 ? 1 : -1);
          }}
          onClick={e => {
            if (window.getSelection()?.toString()) return;
            const rect = e.currentTarget.getBoundingClientRect();
            flip(e.clientX < rect.left + rect.width / 2 ? -1 : 1);
          }}>
          {sheet(left, true)}
          {spread === 2 && sheet(right)}
          {turn && <PageTurn
            forward={direction === 1}
            single={spread === 1}
            front={sheet(direction === 1 ? page + spread - 1 : page - 1)}
            back={sheet(direction === 1 ? page + spread : page)}
            drag={turn.drag}
            syncRef={syncRef}
            finish={finishTurn}
          />}
          {([-1, 1] as const).map(side => {
            if (side === -1 ? !page : page + spread >= count) return null;
            return ["top","bottom"].map(edge => <div
              key={side + edge}
              aria-hidden="true"
              className={`page-corner ${edge} ${side === 1 ? "right" : "left"}`}
              onPointerDown={event => startGrab(event, side)}
              onPointerMove={moveGrab}
              onPointerUp={event => endGrab(event)}
              onPointerCancel={event => endGrab(event, true)}
              onLostPointerCapture={event => endGrab(event, true)}
              onClick={event => event.stopPropagation()}
              onTouchStart={event => event.stopPropagation()}
              onTouchEnd={event => event.stopPropagation()}
            />);
          })}
        </div>}
      <footer>
        <button aria-label={page === 0 ? "Show cover" : "Previous page"} title={page === 0 ? "Show cover" : "Previous page"} onClick={() => flip(-1)}>←</button>
        <span aria-live="polite">{page + 1}{spread === 2 && page + 1 < count ? '–' + (page + 2) : ''} / {count}</span>
        <button aria-label="Next page" disabled={page + spread >= count} onClick={() => flip(1)}>→</button>
      </footer>
      {watching && <BookVideo book={book} close={() => setWatching(false)} />}
      <article className="sr-only">{book.source && <p>{book.source.speaker} · {book.source.show}. Reflection by Jack Lesser.</p>}{content}</article>
    </dialog>
  );
}
