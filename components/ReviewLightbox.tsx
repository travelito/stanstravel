"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";

// Loaded only when a visitor opens a review photo (see ReviewPhotos), so it
// costs nothing on the initial page load.
export default function ReviewLightbox({
  photos,
  startIndex,
  locale,
  onClose,
}: {
  photos: { thumb: string; full: string }[];
  startIndex: number;
  locale: Locale;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(startIndex);
  const go = (i: number) => {
    if (i >= 0 && i < photos.length) setIndex(i);
  };

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
      if (e.key === "ArrowRight") setIndex((i) => Math.min(photos.length - 1, i + 1));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, photos.length]);

  const btn =
    "absolute z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-ink text-plaster transition-colors hover:bg-turquoise";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/95"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <button type="button" onClick={onClose} aria-label={t(locale, "reviewClose")} className={`${btn} right-4 top-4`}>
        ×
      </button>
      {index > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            go(index - 1);
          }}
          aria-label={t(locale, "reviewPrev")}
          className={`${btn} left-2 sm:left-4`}
        >
          ‹
        </button>
      )}
      {index < photos.length - 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            go(index + 1);
          }}
          aria-label={t(locale, "reviewNext")}
          className={`${btn} right-2 sm:right-4`}
        >
          ›
        </button>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photos[index].full}
        alt=""
        decoding="async"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] max-w-[92vw] object-contain"
      />
      {photos.length > 1 && (
        <div className="absolute inset-x-0 bottom-4 text-center font-mono text-sm text-plaster">
          {index + 1} / {photos.length}
        </div>
      )}
    </div>
  );
}
