import Link from "next/link";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { cityLabel, cityLabelIn } from "@/lib/cities";
import { cityPagePath } from "@/lib/city-pages";
import type { Excursion } from "@/lib/data/excursions";
import { getReviewStats } from "@/lib/data/reviews";
import { ExcursionCard } from "@/components/ExcursionCard";
import { PhoneSwipeRow } from "@/components/PhoneSwipeRow";

// Excursion cards grouped by city: the full list and the single-city pages.
export async function ExcursionSections({
  sections,
  locale,
  showCityHeadings = true,
}: {
  sections: [string, Excursion[]][];
  locale: Locale;
  showCityHeadings?: boolean;
}) {
  const reviewStats = new Map(
    await Promise.all(
      sections
        .flatMap(([, items]) => items)
        .map(async (excursion) => {
          const stats = await getReviewStats({ listingType: "excursion", listingSlug: excursion.slug });
          return [excursion.slug, stats] as const;
        })
    )
  );

  return (
    <>
      {sections.map(([city, items], sectionIndex) => {
        const cards = items.map((excursion, itemIndex) => {
          const stats = reviewStats.get(excursion.slug);
          return (
            <ExcursionCard
              key={excursion.slug}
              excursion={excursion}
              locale={locale}
              priority={sectionIndex === 0 && itemIndex === 0}
              rating={stats?.average}
              reviewCount={stats?.count ?? 0}
            />
          );
        });

        return (
          <div key={city} className="mb-14">
            {/* On a city page the h1 already names the city; the h2 stays for screen readers. */}
            {showCityHeadings ? (
              <div className="mb-6 flex items-baseline justify-between gap-4">
                <h2 className="font-display text-2xl">{cityLabel(city, locale)}</h2>
                <span className="font-mono text-sm text-ink/60 sm:hidden" aria-hidden="true">{items.length}</span>
              </div>
            ) : (
              <h2 className="sr-only">{cityLabel(city, locale)}</h2>
            )}
            {showCityHeadings ? (
              <>
                <PhoneSwipeRow>{cards}</PhoneSwipeRow>
                <Link
                  href={`/${locale}${cityPagePath(city)}`}
                  className="mt-4 block rounded-lg border border-turquoiseDark px-4 py-3 text-center text-sm font-semibold text-turquoiseDark sm:hidden"
                >
                  {t(locale, "seeAllExcursionsIn")} {cityLabelIn(city, locale)} ({items.length}) →
                </Link>
              </>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{cards}</div>
            )}
          </div>
        );
      })}
    </>
  );
}
