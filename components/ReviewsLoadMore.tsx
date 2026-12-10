"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { PUBLIC_REVIEW_COLUMNS, rowToPublicReview, type PublicReview } from "@/lib/reviews";
import { REVIEWS_PAGE_SIZE } from "@/lib/data/reviews-constants";
import { ReviewCard } from "@/components/ReviewCard";
import { reviewListingLabel } from "@/lib/review-listing";
import type { ReviewTarget } from "@/lib/review-targets";

export function ReviewsLoadMore({
  locale,
  initialReviews,
  total,
  targets,
}: {
  locale: Locale;
  initialReviews: PublicReview[];
  total: number;
  targets: ReviewTarget[];
}) {
  const [pages, setPages] = useState<Record<number, PublicReview[]>>({ 1: initialReviews });
  const [currentPage, setCurrentPage] = useState(1);
  const [cardsPerView, setCardsPerView] = useState<2 | 3 | 4>(3);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const dragStartX = useRef(0);
  const dragStartScroll = useRef(0);
  const returnToEnd = useRef(false);
  const totalPages = Math.ceil(total / REVIEWS_PAGE_SIZE);
  const visibleReviews = pages[currentPage] ?? [];
  const cardWidthClass = {
    2: "md:w-[calc((100%-1rem)/2)]",
    3: "md:w-[calc((100%-2rem)/3)]",
    4: "md:w-[calc((100%-3rem)/4)]",
  }[cardsPerView];

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollLeft = returnToEnd.current ? track.scrollWidth : 0;
    returnToEnd.current = false;
  }, [currentPage]);

  const goToPage = async (page: number, fromEnd = false) => {
    if (page < 1 || page > totalPages || loading || page === currentPage) return;
    setError(false);
    const cached = pages[page];
    if (cached) {
      returnToEnd.current = fromEnd;
      setCurrentPage(page);
      return;
    }

    setLoading(true);
    const { supabase } = await import("@/lib/supabase");
    const start = (page - 1) * REVIEWS_PAGE_SIZE;
    const { data, error: err } = await supabase
      .from("reviews")
      .select(PUBLIC_REVIEW_COLUMNS)
      .eq("status", "approved")
      .order("published_at", { ascending: false })
      .range(start, start + REVIEWS_PAGE_SIZE - 1);
    setLoading(false);
    if (err || !data) {
      setError(true);
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const nextReviews = (data as any[]).map(rowToPublicReview);
    setPages((prev) => ({ ...prev, [page]: nextReviews }));
    returnToEnd.current = fromEnd;
    setCurrentPage(page);
  };

  const moveCarousel = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track || loading) return;
    const step = (track.clientWidth / cardsPerView + 16) * cardsPerView;
    if (direction > 0) {
      const remaining = track.scrollWidth - track.clientWidth - track.scrollLeft;
      if (remaining <= step + 2 && currentPage < totalPages) {
        void goToPage(currentPage + 1);
        return;
      }
    } else if (track.scrollLeft <= 2 && currentPage > 1) {
      void goToPage(currentPage - 1, true);
      return;
    }
    track.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <section className="mt-10 w-full" aria-label={t(locale, "reviewsTitle")}>
      <div className="mb-4 hidden items-center justify-end gap-2 md:flex" aria-label="Reviews shown at once">
        <span className="mr-1 text-sm text-ink/70">Show:</span>
        {([2, 3, 4] as const).map((count) => (
          <button
            key={count}
            type="button"
            onClick={() => setCardsPerView(count)}
            aria-pressed={cardsPerView === count}
            className={`min-w-9 rounded-md border px-3 py-2 text-sm transition-colors ${cardsPerView === count ? "border-indigo bg-indigo text-plaster" : "border-indigo/30 text-indigo hover:bg-indigo/10"}`}
          >
            {count}
          </button>
        ))}
      </div>

      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory items-stretch gap-4 overflow-x-auto overscroll-x-contain pb-4 scroll-smooth cursor-grab active:cursor-grabbing select-none"
        onMouseDown={(event) => {
          if (event.button !== 0) return;
          dragging.current = true;
          dragStartX.current = event.pageX - (trackRef.current?.offsetLeft ?? 0);
          dragStartScroll.current = trackRef.current?.scrollLeft ?? 0;
        }}
        onMouseMove={(event) => {
          if (!dragging.current || !trackRef.current) return;
          event.preventDefault();
          const x = event.pageX - trackRef.current.offsetLeft;
          trackRef.current.scrollLeft = dragStartScroll.current - (x - dragStartX.current);
        }}
        onMouseUp={() => { dragging.current = false; }}
        onMouseLeave={() => { dragging.current = false; }}
      >
        {visibleReviews.map((r) => (
          <div key={r.id} className={`w-[85vw] flex-shrink-0 snap-start md:w-auto ${cardWidthClass}`}>
            <ReviewCard review={r} locale={locale} listing={reviewListingLabel(r, targets, locale)} />
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <button type="button" onClick={() => moveCarousel(-1)} disabled={(currentPage === 1 && (trackRef.current?.scrollLeft ?? 0) <= 2) || loading} aria-label="Previous reviews" className="rounded-md border border-indigo px-3 py-2 text-indigo transition-colors hover:bg-indigo hover:text-plaster disabled:cursor-not-allowed disabled:opacity-40">←</button>
        {totalPages > 1 && pageNumbers.map((page) => (
          <button key={page} type="button" onClick={() => goToPage(page)} disabled={loading} aria-current={currentPage === page ? "page" : undefined} className={`min-w-9 rounded-md border px-3 py-2 text-sm transition-colors disabled:opacity-60 ${currentPage === page ? "border-indigo bg-indigo text-plaster" : "border-indigo/30 text-indigo hover:bg-indigo/10"}`}>
            {page}
          </button>
        ))}
        <button type="button" onClick={() => moveCarousel(1)} disabled={(currentPage === totalPages && !!trackRef.current && trackRef.current.scrollLeft + trackRef.current.clientWidth >= trackRef.current.scrollWidth - 2) || loading} aria-label="Next reviews" className="rounded-md border border-indigo px-3 py-2 text-indigo transition-colors hover:bg-indigo hover:text-plaster disabled:cursor-not-allowed disabled:opacity-40">→</button>
      </div>
      {loading && <p className="mt-3 text-center text-sm text-ink/70">{t(locale, "reviewsLoading")}</p>}
      {error && <p className="mt-3 text-center text-sm text-red-700">{t(locale, "reviewsLoadError")}</p>}
    </section>
  );
}
