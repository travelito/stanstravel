import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import type { PublicReview } from "@/lib/reviews";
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

export function ReviewCard({ review, locale }: { review: PublicReview; locale: Locale }) {
  const date = formatDate(review.publishedAt ?? review.createdAt, locale);
  return (
    <article className="rounded-lg border border-ink/10 bg-white/50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="font-display text-base">
          {review.authorName}
          {review.authorCountry && <span className="font-body text-sm text-ink/60">, {review.authorCountry}</span>}
        </p>
        <time dateTime={review.publishedAt ?? review.createdAt} className="font-mono text-xs text-ink/60">
          {date}
        </time>
      </div>
      <div className="mt-1">
        <ReviewStars rating={review.rating} locale={locale} />
      </div>
      <p className="mt-3 whitespace-pre-line leading-relaxed text-ink/90">{review.body}</p>
      <ReviewPhotos photos={review.photos} locale={locale} />
      {review.ownerReply && (
        <div className="mt-4 rounded-md border-l-4 border-turquoise bg-plaster px-4 py-3 text-sm">
          <p className="font-mono text-xs uppercase tracking-wide text-turquoiseDark">
            {t(locale, "reviewOwnerReply")}
          </p>
          <p className="mt-1 whitespace-pre-line text-ink/90">{review.ownerReply}</p>
        </div>
      )}
    </article>
  );
}
