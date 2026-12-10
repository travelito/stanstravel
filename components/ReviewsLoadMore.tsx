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

  const pageItems: Array<number | "start-ellipsis" | "end-ellipsis"> = [];
  if (totalPages <= 7) {
    for (let page = 1; page <= totalPages; page += 1) pageItems.push(page);
  } else {
    pageItems.push(1);
    if (currentPage > 3) pageItems.push("start-ellipsis");
    const first = Math.max(2, currentPage - 1);
    const last = Math.min(totalPages - 1, currentPage + 1);
    for (let page = first; page <= last; page += 1) pageItems.push(page);
    if (currentPage < totalPages - 2) pageItems.push("end-ellipsis");
    pageItems.push(totalPages);
  }

  return (
    <section className="mt-10 w-full" aria-label={t(locale, "reviewsTitle")}>
      <div className="grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 min-[1280px]:grid-cols-4">
        {pages[currentPage]?.map((review) => (
          <ReviewCard
            key={review.id}
            review={review}
            locale={locale}
            listing={reviewListingLabel(review, targets, locale)}
          />
        ))}
      </div>

      {totalPages > 1 && (
        <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="Reviews pagination">
          <button
            type="button"
            onClick={() => void goToPage(currentPage - 1)}
            disabled={currentPage === 1 || loading}
            aria-label="Previous page"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-indigo/30 text-lg text-indigo transition-colors hover:bg-indigo hover:text-plaster disabled:cursor-not-allowed disabled:opacity-40"
          >
            ←
          </button>

          {pageItems.map((item, index) =>
            typeof item === "number" ? (
              <button
                key={item}
                type="button"
                onClick={() => void goToPage(item)}
                disabled={loading}
                aria-current={currentPage === item ? "page" : undefined}
                className={`min-w-10 rounded-md border px-3 py-2 text-sm transition-colors disabled:opacity-60 ${
                  currentPage === item
                    ? "border-indigo bg-indigo text-plaster"
                    : "border-indigo/30 text-indigo hover:bg-indigo/10"
                }`}
              >
                {item}
              </button>
            ) : (
              <span key={item} className="px-1 text-ink/60" aria-hidden="true">…</span>
            )
          )}

          <button
            type="button"
            onClick={() => void goToPage(currentPage + 1)}
            disabled={currentPage === totalPages || loading}
            aria-label="Next page"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-indigo/30 text-lg text-indigo transition-colors hover:bg-indigo hover:text-plaster disabled:cursor-not-allowed disabled:opacity-40"
          >
            →
          </button>
        </nav>
      )}

      {loading && <p className="mt-3 text-center text-sm text-ink/70">{t(locale, "reviewsLoading")}</p>}
      {error && <p className="mt-3 text-center text-sm text-red-700">{t(locale, "reviewsLoadError")}</p>}
    </section>
  );
}
