"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import type { Photo } from "@/lib/storage";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";

// Photos side by side: swipe on a phone, arrows on a computer. Nothing opens
// full screen on click.
export function PhotoSlider({ photos, alt, locale }: { photos: Photo[]; alt: string; locale: Locale }) {
  const [selected, setSelected] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  const goTo = (index: number) => {
    const track = trackRef.current;
    if (track) track.scrollTo({ left: index * track.clientWidth, behavior: "smooth" });
  };

  const onScroll = () => {
    const track = trackRef.current;
    if (track?.clientWidth) setSelected(Math.round(track.scrollLeft / track.clientWidth));
  };

  const arrowClass =
    "absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-plaster/95 text-ink shadow-sm hover:bg-white sm:inline-flex";

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-ink/5 sm:max-w-2xl">
      <div
        ref={trackRef}
        onScroll={onScroll}
        tabIndex={photos.length > 1 ? 0 : undefined}
        className="no-scrollbar flex h-full w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {photos.map((photo, index) => (
          <div key={photo.medium + index} className="relative h-full min-w-full flex-shrink-0 snap-center overflow-hidden">
            {/* Blurred copy fills the space around a photo of another shape.
                Same file as the photo, so nothing extra is downloaded. */}
            <Image
              src={photo.medium}
              alt=""
              aria-hidden="true"
              fill
              priority={index === 0}
              sizes="(max-width: 672px) 100vw, 672px"
              className="scale-110 object-cover blur-xl"
            />
            <Image
              src={photo.medium}
              alt={index === 0 ? alt : `${alt} — ${index + 1}`}
              fill
              priority={index === 0}
              sizes="(max-width: 672px) 100vw, 672px"
              className="object-contain"
            />
          </div>
        ))}
      </div>

      {photos.length > 1 && (
        <>
          {selected > 0 && (
            <button type="button" onClick={() => goTo(selected - 1)} aria-label={t(locale, "galleryPrev")} className={arrowClass + " left-3"}>
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          {selected < photos.length - 1 && (
            <button type="button" onClick={() => goTo(selected + 1)} aria-label={t(locale, "galleryNext")} className={arrowClass + " right-3"}>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
            <div className="flex items-center gap-2 rounded-full bg-ink/35 px-3 py-2 backdrop-blur-sm" aria-hidden="true">
              {photos.map((photo, index) => (
                <span
                  key={photo.medium + "-dot-" + index}
                  className={"h-2 w-2 rounded-full transition-colors " + (selected === index ? "bg-white" : "bg-white/55")}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
