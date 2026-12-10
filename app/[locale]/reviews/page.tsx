import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, locales, type Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { localizedAlternates } from "@/lib/seo";
import { getApprovedReviews, getReviewStats, REVIEWS_PAGE_SIZE } from "@/lib/data/reviews";
import { ReviewCard } from "@/components/ReviewCard";
import { ReviewStars } from "@/components/ReviewStars";
import { ReviewsLoadMore } from "@/components/ReviewsLoadMore";
import { getReviewTargets } from "@/lib/review-targets";
import { reviewListingLabel } from "@/lib/review-listing";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const locale = params.locale as Locale;
  return {
    title: `${t(locale, "reviewsTitle")} — ${t(locale, "siteName")}`,
    description: t(locale, "reviewsMetaDescription"),
    alternates: localizedAlternates("/reviews", locale),
  };
}

export default async function ReviewsPage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const [reviews, stats, targets] = await Promise.all([
    getApprovedReviews({}, REVIEWS_PAGE_SIZE),
    getReviewStats({}),
    getReviewTargets(),
  ]);

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <nav aria-label="breadcrumb" className="mb-6 font-mono text-sm text-ink/70">
        <Link href={`/${locale}`} className="hover:text-turquoise">
          {t(locale, "navHome")}
        </Link>{" "}
        / {t(locale, "reviewsTitle")}
      </nav>
      <h1 className="font-display text-3xl">{t(locale, "reviewsTitle")}</h1>
      <p className="mt-3 leading-relaxed text-ink/80">{t(locale, "reviewsIntro")}</p>
      {stats.count > 0 && stats.average !== null && (
        <p className="mt-4 flex flex-wrap items-center gap-3 text-sm text-ink/70">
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
        <Link
          href={`/${locale}/reviews/new`}
          className="inline-block rounded-md bg-indigo px-4 py-2 text-plaster transition-colors hover:bg-turquoise"
        >
          {t(locale, "reviewsWrite")}
        </Link>
      </div>

      {reviews.length === 0 ? (
        <p className="mt-10 text-ink/70">{t(locale, "reviewsEmpty")}</p>
      ) : (
        <div className="mt-10 flex snap-x snap-mandatory items-stretch gap-4 overflow-x-auto overscroll-x-contain pb-4 scroll-smooth">
          {reviews.map((r) => (
            <div key={r.id} className="w-[85vw] max-w-[30rem] flex-shrink-0 snap-start">
              <ReviewCard review={r} locale={locale} listing={reviewListingLabel(r, targets, locale)} />
            </div>
          ))}
        </div>
      )}
      <ReviewsLoadMore locale={locale} firstOffset={reviews.length} total={stats.count} targets={targets} />
    </div>
  );
}
