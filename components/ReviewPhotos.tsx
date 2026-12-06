"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";

const ReviewLightbox = dynamic(() => import("@/components/ReviewLightbox"), { ssr: false });

// Small ~400 px thumbnails: lazy, async-decoded, with fixed width/height so
// the page never jumps. The full-size photo is only fetched on click.
export function ReviewPhotos({
  photos,
  locale,
}: {
  photos: { thumb: string; full: string }[];
  locale: Locale;
}) {
  const [open, setOpen] = useState<number | null>(null);
  if (photos.length === 0) return null;

  return (
    <>
      <ul className="mt-3 flex flex-wrap gap-2">
        {photos.map((p, i) => (
          <li key={p.thumb}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={`${t(locale, "reviewOpenPhoto")} ${i + 1}`}
              className="block overflow-hidden rounded-md border border-ink/10"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.thumb}
                alt=""
                width={96}
                height={96}
                loading="lazy"
                decoding="async"
                className="h-24 w-24 object-cover"
              />
            </button>
          </li>
        ))}
      </ul>
      {open !== null && (
        <ReviewLightbox photos={photos} startIndex={open} locale={locale} onClose={() => setOpen(null)} />
      )}
    </>
  );
}
