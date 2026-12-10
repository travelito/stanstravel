"use client";

import { useState } from "react";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { PUBLIC_REVIEW_COLUMNS, rowToPublicReview, type PublicReview } from "@/lib/reviews";
import { REVIEWS_PAGE_SIZE } from "@/lib/data/reviews-constants";
import { ReviewCard } from "@/components/ReviewCard";
import { reviewListingLabel } from "@/lib/review-listing";
import type { ReviewTarget } from "@/lib/review-targets";

// Pagination for /reviews: the first page is rendered on the server; the next
// pages are fetched straight from Supabase by the browser, so they cost no
// Vercel function calls.
export function ReviewsLoadMore({
  locale,
  firstOffset,
  total,
  targets,
}: {
  locale: Locale;
  firstOffset: number;
  total: number;
  targets: ReviewTarget[];
}) {
  const [items, setItems] = useState<PublicReview[]>([]);
  const [offset, setOffset] = useState(firstOffset);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const loadMore = async () => {
    setLoading(true);
    setError(false);
    // Loaded on demand so the Supabase client is not part of the first page load.
    const { supabase } = await import("@/lib/supabase");
    const { data, error: err } = await supabase
      .from("reviews")
      .select(PUBLIC_REVIEW_COLUMNS)
      .eq("status", "approved")
      .order("published_at", { ascending: false })
      .range(offset, offset + REVIEWS_PAGE_SIZE - 1);
    setLoading(false);
    if (err || !data) {
      setError(true);
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setItems((prev) => [...prev, ...(data as any[]).map(rowToPublicReview)]);
    setOffset((o) => o + data.length);
  };

  return (
    <>
      {items.length > 0 && (
        <div className="mt-4 flex snap-x snap-mandatory items-stretch gap-4 overflow-x-auto overscroll-x-contain pb-4 scroll-smooth">
          {items.map((r) => (
            <div key={r.id} className="w-[85vw] max-w-[30rem] flex-shrink-0 snap-start">
              <ReviewCard review={r} locale={locale} listing={reviewListingLabel(r, targets, locale)} />
            </div>
          ))}
        </div>
      )}
      {offset < total && (
        <div className="mt-6">
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            className="rounded-md border border-indigo px-4 py-2 text-indigo transition-colors hover:bg-indigo hover:text-plaster disabled:opacity-60"
          >
            {loading ? t(locale, "reviewsLoading") : t(locale, "reviewsLoadMore")}
          </button>
          {error && <p className="mt-2 text-sm text-red-700">{t(locale, "reviewsLoadError")}</p>}
        </div>
      )}
    </>
  );
}
