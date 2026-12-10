"use client";

import { useState } from "react";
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const totalPages = Math.ceil(total / REVIEWS_PAGE_SIZE);
  const visibleReviews = pages[currentPage] ?? [];

  const goToPage = async (page: number) => {
    if (page < 1 || page > totalPages || loading || page === currentPage) return;
    setError(false);
    const cached = pages[page];
    if (cached) {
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
    setCurrentPage(page);
  };

  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <section className="mt-10 w-full" aria-label={t(locale, "reviewsTitle")}>
      <div className="flex snap-x snap-mandatory items-stretch gap-4 overflow-x-auto overscroll-x-contain pb-4 scroll-smooth">
        {visibleReviews.map((r) => (
          <div key={r.id} className="w-[85vw] flex-shrink-0 snap-start md:w-[calc((100%-1rem)/2)]">
            <ReviewCard review={r} locale={locale} listing={reviewListingLabel(r, targets, locale)} />
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <nav className="mt-5 flex items-center justify-center gap-2" aria-label="Reviews pagination">
          <button type="button" onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1 || loading} aria-label="Previous two reviews" className="rounded-md border border-indigo px-3 py-2 text-indigo transition-colors hover:bg-indigo hover:text-plaster disabled:cursor-not-allowed disabled:opacity-40">←</button>
          {pageNumbers.map((page) => (
            <button key={page} type="button" onClick={() => goToPage(page)} disabled={loading} aria-current={currentPage === page ? "page" : undefined} className={`min-w-9 rounded-md border px-3 py-2 text-sm transition-colors disabled:opacity-60 ${currentPage === page ? "border-indigo bg-indigo text-plaster" : "border-indigo/30 text-indigo hover:bg-indigo/10"}`}>
              {page}
            </button>
          ))}
          <button type="button" onClick={() => goToPage(currentPage + 1)} disabled={currentPage === totalPages || loading} aria-label="Next two reviews" className="rounded-md border border-indigo px-3 py-2 text-indigo transition-colors hover:bg-indigo hover:text-plaster disabled:cursor-not-allowed disabled:opacity-40">→</button>
        </nav>
      )}
      {loading && <p className="mt-3 text-center text-sm text-ink/70">{t(locale, "reviewsLoading")}</p>}
      {error && <p className="mt-3 text-center text-sm text-red-700">{t(locale, "reviewsLoadError")}</p>}
    </section>
  );
}
