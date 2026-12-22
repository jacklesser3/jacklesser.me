import { useLayoutEffect, useRef, useState } from "react";
import type { BookInfo } from "./booksData";

// The first video is the one embedded in the published reflection or essay.
export const bookVideos: Partial<Record<string, readonly [string, string][]>> = {
  naval: [["KxqsQ4xKlt8", "Jack’s reflection"], ["3qHkcs3kG44", "Original episode"]],
  "dr-k": [["KIE9spazZCk", "Jack’s reflection"], ["zj40FT631P4", "Original episode"]],
  goggins: [["0LFzmYOxEZo", "Jack’s reflection"], ["ngvOyccUzzY", "Original episode"]],
  hermes: [["GQjivZw7Weg", "Jack’s reflection"]],
  gilbert: [["cXTUixoCmt0", "Jack’s reflection"], ["afTSoaIKwNs", "Original episode"]],
  kobe: [["6XrpmLnRIQk", "Jack’s reflection"], ["g2cQ2kD6lzs", "Original episode"]],
  "this-is-water": [["UQIJpGvoztQ", "Jack’s reflection"], ["DCbGM4mqEVw", "Original speech"]],
  "ben-francis": [["bj4iFGQW4GU", "Jack’s reflection"], ["QfKwidYQW6M", "Original episode"]],
  "make-your-bed": [["dPnREDvMoRI", "Jack’s reflection"], ["yaQZFhrW0fU", "Original speech"]],
  "bunny-hop": [["9yRme0C2pmI", "Turn My Swag On"]],
  "diaphragmatic-breathing": [["Vi0_7idqcFI", "Breathing exercise"], ["E2qCSu75cOk", "Breathing bells"]],
};

export function BookVideo({ book, close }: { book: BookInfo; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState(0);
  const videos = bookVideos[book.id]!;

  useLayoutEffect(() => {
    const player = dialog.current!;
    player.showModal();
    return () => player.close();
  }, []);

  const [id, label] = videos[current];
  return (
    <dialog ref={dialog} className="book-video" aria-label={book.title}
      onKeyDown={e => e.stopPropagation()}
      onCancel={e => { e.preventDefault(); e.stopPropagation(); close(); }}
      onClick={e => {
        e.stopPropagation();
        if (e.target === e.currentTarget) close();
      }}>
      <div>
        <div className="video-actions">
          <strong>{book.title}</strong>
          <button type="button" onClick={close}>Back to book ×</button>
        </div>
        <iframe key={id} title={book.title + " — " + label}
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          referrerPolicy="strict-origin-when-cross-origin"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen />
        <div className="video-actions">
          {videos.length > 1 && videos.map(([key, name], index) =>
            <button key={key} type="button" aria-pressed={index === current}
              onClick={() => setCurrent(index)}>{name}</button>)}
          <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer">
            Watch on YouTube ↗
          </a>
        </div>
      </div>
    </dialog>
  );
}
