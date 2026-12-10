"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import type { Photo } from "@/lib/storage";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";

// Photos side by side: swipe on a phone, arrows on a computer. Nothing opens
// full screen on click.
//
// With `href` it is the photo area of a list card: a tap opens that page, and
// swiping through photos works on phones only (wider screens show the first one).
export function PhotoSlider({
  photos,
  alt,
  locale,
  href,
  priority = !href,
}: {
  photos: Photo[];
  alt: string;
  locale: Locale;
  href?: string;
  priority?: boolean;
}) {
  const [selected, setSelected] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const card = Boolean(href);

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
    <div
      className={
        "relative w-full overflow-hidden bg-ink/5 " +
        (card ? "aspect-[4/3]" : "h-72 rounded-xl sm:aspect-[4/3] sm:h-auto sm:max-w-2xl")
      }
    >
      <div
        ref={trackRef}
        onScroll={onScroll}
        tabIndex={!card && photos.length > 1 ? 0 : undefined}
        // On a card, swiping past the last photo moves on to the next card.
        className={
          "no-scrollbar flex h-full w-full snap-x snap-mandatory overflow-x-auto " +
          (card ? "sm:overflow-hidden" : "overscroll-x-contain")
        }
      >
        {photos.map((photo, index) => {
          const image = (
            <Image
              src={photo.medium}
              alt={index === 0 ? alt : `${alt} — ${index + 1}`}
              fill
              priority={priority && index === 0}
              sizes={card ? "(max-width: 640px) 85vw, (max-width: 1024px) 50vw, 33vw" : "(max-width: 672px) 100vw, 672px"}
              className="object-cover"
            />
          );
          return (
            <div
              key={photo.medium + index}
              className={"relative h-full min-w-full flex-shrink-0 snap-center" + (card && index > 0 ? " sm:hidden" : "")}
            >
              {href ? (
                <Link href={href} className="absolute inset-0" tabIndex={index > 0 ? -1 : undefined}>
                  {image}
                </Link>
              ) : (
                image
              )}
            </div>
          );
        })}
      </div>

      {photos.length > 1 && (
        <>
          {!card && selected > 0 && (
            <button type="button" onClick={() => goTo(selected - 1)} aria-label={t(locale, "galleryPrev")} className={arrowClass + " left-3"}>
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          {!card && selected < photos.length - 1 && (
            <button type="button" onClick={() => goTo(selected + 1)} aria-label={t(locale, "galleryNext")} className={arrowClass + " right-3"}>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          <div className={"pointer-events-none absolute inset-x-0 bottom-3 flex justify-center" + (card ? " sm:hidden" : "")}>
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
