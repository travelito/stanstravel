"use client";

import Link from "next/link";
import { useState } from "react";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import type { PublicReview } from "@/lib/reviews";
import type { ReviewListingLabel } from "@/lib/review-listing";
import { ReviewStars } from "@/components/ReviewStars";
import { ReviewPhotos } from "@/components/ReviewPhotos";

function formatDate(iso: string, locale: Locale): string {
  return new Date(iso).toLocaleDateString(locale === "ru" ? "ru-RU" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

const COMPACT_LONG_TEXT = 260;

const TYPE_LABEL_KEY = {
  tour: "reviewTypeTour",
  excursion: "reviewTypeExcursion",
  transfer: "reviewTypeTransfer",
  train_ticket: "reviewTypeTrainTicket",
} as const;

export function ReviewCard({
  review,
  locale,
  compact = false,
  listing = null,
}: {
  review: PublicReview;
  locale: Locale;
  compact?: boolean;
  listing?: ReviewListingLabel | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const isLongReview = review.body.length > COMPACT_LONG_TEXT;
  const date = formatDate(review.publishedAt ?? review.createdAt, locale);

  return (
    <article className={`rounded-lg border border-ink/10 bg-white/50 p-5 ${compact ? "h-full" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="font-display text-base">
          {review.authorName}
          {review.authorCountry && <span className="font-body text-sm text-ink/70">, {review.authorCountry}</span>}
        </p>
        <time dateTime={review.publishedAt ?? review.createdAt} className="font-mono text-xs text-ink/70">
          {date}
        </time>
      </div>
      <div className="mt-1">
        <ReviewStars rating={review.rating} locale={locale} />
      </div>
      {listing && (
        <p className={`mt-2 text-sm text-ink/70 ${compact ? "line-clamp-2" : ""}`}>
          {t(locale, TYPE_LABEL_KEY[listing.type])}:{ " "}
          <Link href={listing.href} className="text-turquoiseDark hover:text-indigo">
            {listing.title}
          </Link>
        </p>
      )}
      <p className={`mt-3 whitespace-pre-line leading-relaxed text-ink/90 ${compact || (isLongReview && !expanded) ? "line-clamp-6" : ""}`}>
        {review.body}
      </p>
      {compact && isLongReview && (
        <Link href={`/${locale}/reviews`} className="mt-1 inline-block font-mono text-xs text-turquoiseDark hover:text-indigo">
          {t(locale, "reviewsReadFull")}
        </Link>
      )}
      {!compact && isLongReview && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-label={expanded
            ? (locale === "ru" ? "Свернуть отзыв" : "Collapse review")
            : (locale === "ru" ? "Читать отзыв полностью" : "Read full review")}
          title={expanded
            ? (locale === "ru" ? "Свернуть" : "Show less")
            : (locale === "ru" ? "Читать дальше" : "Read more")}
          className="mt-1 inline-flex h-8 w-8 items-center justify-center rounded-full border border-indigo/30 text-lg leading-none text-indigo transition-colors hover:bg-indigo hover:text-plaster"
        >
          <span aria-hidden="true">{expanded ? "↑" : "↓"}</span>
        </button>
      )}
      <ReviewPhotos photos={compact ? review.photos.slice(0, 3) : review.photos} locale={locale} />
      {review.ownerReply && (
        <div className="mt-4 rounded-md border-l-4 border-turquoise bg-plaster px-4 py-3 text-sm">
          <p className="font-mono text-xs uppercase tracking-wide text-turquoiseDark">
            {t(locale, "reviewOwnerReply")}
          </p>
          <p className={`mt-1 whitespace-pre-line text-ink/90 ${compact ? "line-clamp-3" : ""}`}>{review.ownerReply}</p>
        </div>
      )}
    </article>
  );
}
