import Link from "next/link";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import type { Tour } from "@/lib/data/tours";
import type { ReviewStats } from "@/lib/data/reviews";
import { TourCard } from "@/components/TourCard";

export function HomeTourRow({
  tours,
  locale,
  reviewStats,
  priorityTourSlug,
}: {
  tours: Tour[];
  locale: Locale;
  reviewStats?: Map<string, ReviewStats>;
  priorityTourSlug?: string;
}) {
  return (
    <section className="py-8">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-3xl">{t(locale, "homeToursTitle")}</h2>
          <p className="mt-2 max-w-3xl font-body text-base leading-relaxed text-ink/75">{t(locale, "homeToursSubtitle")}</p>
        </div>
        <Link href={`/${locale}/tours`} className="font-mono text-sm text-turquoiseDark hover:text-indigo whitespace-nowrap">
          {t(locale, "homeAllTours")} →
        </Link>
      </div>
      <div className="relative">
        <div
          role="region"
          aria-label={t(locale, "homeToursTitle")}
          tabIndex={0}
          className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2 pr-3 focus-visible:rounded-xl"
        >
          {tours.map((tour) => {
            const stats = reviewStats?.get(tour.slug);
            return (
              <div key={tour.slug} className="w-72 flex-shrink-0 snap-start lg:w-80">
                <TourCard
                  tour={tour}
                  locale={locale}
                  priority={tour.slug === priorityTourSlug}
                  rating={stats?.average}
                  reviewCount={stats?.count ?? 0}
                />
              </div>
            );
          })}
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-plaster to-transparent" />
      </div>
    </section>
  );
}
