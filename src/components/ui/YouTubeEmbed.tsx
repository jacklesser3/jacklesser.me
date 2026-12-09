"use client";

import { useCallback, useState } from "react";

export function YouTubeEmbed({
  videoId,
  title,
  thumbnail,
  className = "",
}: {
  videoId: string;
  title: string;
  thumbnail?: string;
  className?: string;
}) {
  const [playing, setPlaying] = useState(false);
  const focusPlayer = useCallback((frame: HTMLIFrameElement | null) => frame?.focus(), []);

  return (
    <div
      className={`relative overflow-hidden bg-black ${className}`}
      style={{ paddingBottom: "56.25%" }}
    >
      {playing ? (
        <iframe
          ref={focusPlayer}
          title={title}
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&cc_load_policy=1&modestbranding=1&rel=0&showinfo=0&iv_load_policy=3&controls=1`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          style={{ border: "none" }}
        />
      ) : (
        <button type="button" aria-label={`Play ${title}`} className="group absolute inset-0 w-full cursor-pointer focus-visible:outline-offset-[-4px]" onClick={() => setPlaying(true)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbnail ?? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`}
            alt=""
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
          />
          {/* Dark overlay */}
          <span className="absolute inset-0 bg-black/20 transition-colors duration-300 group-hover:bg-black/10" />
          {/* Play button */}
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[rgba(217,165,114,0.3)] bg-[rgba(9,9,12,0.7)] backdrop-blur-md transition-all duration-300 motion-safe:group-hover:scale-110 group-hover:border-[rgba(217,165,114,0.5)] group-hover:bg-[rgba(9,9,12,0.8)]">
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
              >
                <path d="M6.5 3.5L16 10L6.5 16.5V3.5Z" fill="#d9a572" />
              </svg>
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
