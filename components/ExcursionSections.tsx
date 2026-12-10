import type { Locale } from "@/lib/locales";
import { cityLabel } from "@/lib/cities";
import type { Excursion } from "@/lib/data/excursions";
import { getReviewStats } from "@/lib/data/reviews";
import { ExcursionCard } from "@/components/ExcursionCard";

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
      {sections.map(([city, items], sectionIndex) => (
        <div key={city} className="mb-14">
          {/* On a city page the h1 already names the city; the h2 stays for screen readers. */}
          <h2 className={showCityHeadings ? "font-display text-2xl mb-6" : "sr-only"}>
            {cityLabel(city, locale)}
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((excursion, itemIndex) => {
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
            })}
          </div>
        </div>
      ))}
    </>
  );
}
