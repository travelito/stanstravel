"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Images } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Photo } from "@/lib/storage";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";

const SWIPE_THRESHOLD = 50;

export function PhotoGallery({ photos, alt, locale }: { photos: Photo[]; alt: string; locale: Locale }) {
  const [selected, setSelected] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const mobileScrollRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const programmaticScroll = useRef(false);
  const visibleThumbs = photos.slice(1, 5);

  const goTo = (index: number) => {
    if (index >= 0 && index < photos.length) setSelected(index);
  };

  useEffect(() => {
    if (!lightboxOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxOpen(false);
      if (event.key === "ArrowLeft") goTo(selected - 1);
      if (event.key === "ArrowRight") goTo(selected + 1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxOpen, selected]);

  useEffect(() => {
    const element = mobileScrollRef.current;
    if (!element) return;
    const target = selected * element.clientWidth;
    if (Math.abs(element.scrollLeft - target) > 10) {
      programmaticScroll.current = true;
      element.scrollTo({ left: target, behavior: "auto" });
      requestAnimationFrame(() => {
        programmaticScroll.current = false;
      });
    }
  }, [selected]);

  const onMobileScroll = () => {
    if (programmaticScroll.current) return;
    const element = mobileScrollRef.current;
    if (!element || !element.clientWidth) return;
    const index = Math.round(element.scrollLeft / element.clientWidth);
    if (index !== selected) setSelected(index);
  };

  const onTouchStart = (event: React.TouchEvent) => {
    touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  };

  const onTouchEnd = (event: React.TouchEvent) => {
    if (!touchStart.current) return;
    const dx = event.changedTouches[0].clientX - touchStart.current.x;
    const dy = event.changedTouches[0].clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dy) > Math.abs(dx)) {
      if (dy > SWIPE_THRESHOLD) setLightboxOpen(false);
      return;
    }
    if (dx > SWIPE_THRESHOLD) goTo(selected - 1);
    if (dx < -SWIPE_THRESHOLD) goTo(selected + 1);
  };

  if (photos.length === 0) return null;

  return (
    <>
      <div className="relative overflow-hidden rounded-xl">
        <div
          ref={mobileScrollRef}
          onScroll={onMobileScroll}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto scroll-smooth bg-ink/5 sm:hidden"
          style={{ aspectRatio: "4 / 3", maxHeight: "60vh" }}
        >
          {photos.map((photo, index) => (
            <button
              key={photo.medium + index}
              type="button"
              onClick={() => { setSelected(index); setLightboxOpen(true); }}
              aria-label={t(locale, "galleryOpenPhoto") + " " + (index + 1)}
              className="relative h-full min-w-full flex-shrink-0 snap-center bg-ink/5"
            >
              <Image
                src={photo.medium}
                alt={index === 0 ? alt : ""}
                fill
                loading={index < 3 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
                sizes="100vw"
                className="object-contain"
              />
            </button>
          ))}
        </div>

        {photos.length > 1 && (
          <>
            <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center sm:hidden">
              <div className="pointer-events-auto flex max-w-[65%] items-center justify-center gap-2 rounded-full bg-ink/35 px-3 py-2 backdrop-blur-sm">
                {photos.map((photo, index) => (
                  <button
                    key={photo.medium + "-dot-" + index}
                    type="button"
                    onClick={() => goTo(index)}
                    aria-label={t(locale, "galleryOpenPhoto") + " " + (index + 1)}
                    aria-current={selected === index ? "true" : undefined}
                    className={"h-2 w-2 flex-shrink-0 rounded-full transition-colors " + (selected === index ? "bg-white" : "bg-white/55")}
                  />
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label={t(locale, "gallerySeeAll") + ": " + photos.length}
              className="absolute bottom-3 right-3 inline-flex items-center gap-2 rounded-full bg-plaster/95 px-3 py-2 font-mono text-sm text-ink shadow-sm backdrop-blur-sm sm:hidden"
            >
              <Images className="h-5 w-5" aria-hidden="true" />
              <span>{selected + 1} / {photos.length}</span>
            </button>
          </>
        )}

        <div className="hidden h-[420px] grid-cols-4 grid-rows-2 gap-2 sm:grid">
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label={t(locale, "galleryOpenPhoto") + " " + (selected + 1)}
            className={"relative overflow-hidden bg-ink/5 " + (photos.length > 1 ? "col-span-2 row-span-2" : "col-span-4 row-span-2")}
          >
            <Image src={photos[selected].medium} alt={alt} fill priority={selected === 0} sizes="(max-width: 1024px) 60vw, 640px" className="object-cover" />
          </button>
          {visibleThumbs.map((photo, offset) => {
            const index = offset + 1;
            const isMoreTile = offset === 3 && photos.length > 5;
            return (
              <button
                key={photo.medium + index}
                type="button"
                onClick={() => {
                  setSelected(index);
                  if (isMoreTile) setLightboxOpen(true);
                }}
                aria-label={isMoreTile ? t(locale, "gallerySeeAll") : t(locale, "galleryOpenPhoto") + " " + (index + 1)}
                className="relative min-h-0 overflow-hidden bg-ink/5"
              >
                <Image src={photo.thumb} alt="" fill loading="eager" sizes="(max-width: 1024px) 22vw, 260px" className="object-cover transition-transform duration-300 hover:scale-[1.03]" />
                {isMoreTile && (
                  <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-ink/65 text-center text-sm font-medium text-plaster">
                    <span className="text-2xl">+{photos.length - 5}</span>
                    <span>{t(locale, "gallerySeeAll")}</span>
                  </span>
                )}
              </button>
            );
          })}
          {photos.length > 1 && (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="absolute bottom-3 right-3 rounded-full bg-ink/75 px-3 py-2 text-xs font-medium text-plaster backdrop-blur-sm hover:bg-ink"
            >
              {t(locale, "gallerySeeAll")} · {photos.length}
            </button>
          )}
        </div>
      </div>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/95"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          role="dialog"
          aria-modal="true"
          aria-label={t(locale, "gallerySeeAll")}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label={t(locale, "galleryClose")}
            className="absolute right-4 top-4 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full bg-ink text-2xl text-plaster hover:bg-turquoise"
          >
            ×
          </button>
          {selected > 0 && (
            <button type="button" onClick={() => goTo(selected - 1)} aria-label={t(locale, "galleryPrev")} className="absolute left-2 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full bg-ink text-plaster hover:bg-turquoise sm:left-4">
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          {selected < photos.length - 1 && (
            <button type="button" onClick={() => goTo(selected + 1)} aria-label={t(locale, "galleryNext")} className="absolute right-2 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full bg-ink text-plaster hover:bg-turquoise sm:right-4">
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          <div className="relative h-[82vh] w-full max-w-6xl px-4">
            <Image key={selected} src={photos[selected].full} alt={alt} fill priority sizes="100vw" className="object-contain" />
          </div>
          <div className="absolute bottom-4 inset-x-0 text-center font-mono text-sm text-plaster">
            {selected + 1} {t(locale, "photoOf")} {photos.length}
          </div>
        </div>
      )}
    </>
  );
}
