import Link from "next/link";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import type { ReviewListingType } from "@/lib/reviews";
import { getApprovedReviews, getReviewStats } from "@/lib/data/reviews";
import { ReviewCard } from "@/components/ReviewCard";
import { ReviewStars } from "@/components/ReviewStars";

const SHOWN = 3;

// "Reviews" block at the bottom of a tour / excursion / transfer / ticket page.
// Shows only a few of the newest approved reviews; the rest live on /reviews.
// Nothing is invented: with no reviews it just invites the first one.
export async function ReviewsSection({
  locale,
  listingType,
  slug,
}: {
  locale: Locale;
  listingType: ReviewListingType;
  slug: string;
}) {
  const scope = { listingType, listingSlug: slug };
  const [reviews, stats] = await Promise.all([getApprovedReviews(scope, SHOWN), getReviewStats(scope)]);
  const writeHref = `/${locale}/reviews/new?type=${listingType}&slug=${encodeURIComponent(slug)}`;

  return (
    <section className="mt-16">
      <h2 className="font-display text-2xl">{t(locale, "reviewsHeading")}</h2>
      {stats.count > 0 && stats.average !== null && (
        <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-ink/70">
          <ReviewStars rating={Math.round(stats.average)} locale={locale} />
          <span>
            {t(locale, "reviewsAverageLabel")} {stats.average.toFixed(1)}
          </span>
          <span>
            {t(locale, "reviewsCountLabel")} {stats.count}
          </span>
        </p>
      )}
      {reviews.length === 0 ? (
        <p className="mt-4 text-ink/70">{t(locale, "reviewsEmpty")}</p>
      ) : (
        <div className="mt-6 flex flex-col gap-4">
          {reviews.map((r) => (
            <ReviewCard key={r.id} review={r} locale={locale} />
          ))}
        </div>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Link
          href={writeHref}
          className="rounded-md bg-indigo px-4 py-2 text-plaster transition-colors hover:bg-turquoise"
        >
          {t(locale, "reviewsWrite")}
        </Link>
        {stats.count > SHOWN && (
          <Link href={`/${locale}/reviews`} className="font-mono text-sm text-turquoiseDark hover:text-indigo">
            {t(locale, "reviewsShowAll")} ({stats.count})
          </Link>
        )}
      </div>
    </section>
  );
}
