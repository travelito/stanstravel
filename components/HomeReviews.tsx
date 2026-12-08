import Link from "next/link";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { getApprovedReviews, getReviewStats } from "@/lib/data/reviews";
import { getReviewTargets } from "@/lib/review-targets";
import { reviewListingLabel } from "@/lib/review-listing";
import { ReviewCard } from "@/components/ReviewCard";
import { ReviewStars } from "@/components/ReviewStars";
import { ReviewsCarousel } from "@/components/ReviewsCarousel";
import { HomeReviewForm } from "@/components/HomeReviewForm";

const SHOWN = 12;

// Bottom of the home page: a sideways row of the newest approved reviews and,
// below it, the form for leaving one. With no approved reviews there is no row
// at all (nothing is invented): only the form.
export async function HomeReviews({ locale }: { locale: Locale }) {
  const [reviews, stats, targets] = await Promise.all([
    getApprovedReviews({}, SHOWN),
    getReviewStats({}),
    getReviewTargets(),
  ]);

  return (
    <section className="py-12">
      {reviews.length > 0 && (
        <div className="mb-14">
          <h2 className="font-display text-2xl">{t(locale, "reviewsTitle")}</h2>
          {stats.average !== null && (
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
          <div className="mt-6">
            <ReviewsCarousel locale={locale}>
              {reviews.map((r) => (
                <ReviewCard key={r.id} review={r} locale={locale} compact listing={reviewListingLabel(r, targets, locale)} />
              ))}
            </ReviewsCarousel>
          </div>
          {stats.count > SHOWN && (
            <p className="mt-4 text-center">
              <Link href={`/${locale}/reviews`} className="font-mono text-sm text-turquoiseDark hover:text-indigo">
                {t(locale, "reviewsShowAll")} ({stats.count})
              </Link>
            </p>
          )}
        </div>
      )}

      <div className="mx-auto max-w-3xl">
        <h2 className="font-display text-2xl">{t(locale, "reviewsWriteTitle")}</h2>
        <p className="mb-6 mt-3 text-ink/80">{t(locale, "reviewsFormIntro")}</p>
        <HomeReviewForm locale={locale} targets={targets} />
      </div>
    </section>
  );
}
