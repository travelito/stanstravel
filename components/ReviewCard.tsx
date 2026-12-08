import Link from "next/link";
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

// `compact`: card for the sideways row on the home page. The text is cut to a
// few lines (full text on /reviews) and at most 3 photos are shown, so that all
// cards in the row have a similar height.
const TYPE_LABEL_KEY = {
  tour: "reviewTypeTour",
  excursion: "reviewTypeExcursion",
  transfer: "reviewTypeTransfer",
  train_ticket: "reviewTypeTrainTicket",
} as const;

// `listing`: what the review is about (shown under the stars, with a link).
// Left out on the page of that listing itself, where it would repeat the page.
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
          {t(locale, TYPE_LABEL_KEY[listing.type])}:{" "}
          <Link href={listing.href} className="text-turquoiseDark hover:text-indigo">
            {listing.title}
          </Link>
        </p>
      )}
      <p className={`mt-3 whitespace-pre-line leading-relaxed text-ink/90 ${compact ? "line-clamp-6" : ""}`}>
        {review.body}
      </p>
      {compact && review.body.length > COMPACT_LONG_TEXT && (
        <Link href={`/${locale}/reviews`} className="mt-1 inline-block font-mono text-xs text-turquoiseDark hover:text-indigo">
          {t(locale, "reviewsReadFull")}
        </Link>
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
