import Link from "next/link";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { cityLabel, cityLabelIn } from "@/lib/cities";
import type { Excursion } from "@/lib/data/excursions";
import type { ReviewStats } from "@/lib/data/reviews";
import { ExcursionCard } from "@/components/ExcursionCard";

export function CityExcursionRow({
  city,
  excursions,
  locale,
  reviewStats,
}: {
  city: string;
  excursions: Excursion[];
  locale: Locale;
  reviewStats?: Map<string, ReviewStats>;
}) {
  return (
    <section className="py-8">
      <div className="flex flex-col gap-1 mb-6 sm:flex-row sm:items-baseline sm:justify-between sm:gap-0">
        <h2 className="font-display text-2xl">{cityLabel(city, locale)}</h2>
        <Link
          href={`/${locale}/excursions?city=${city}`}
          className="font-mono text-sm text-turquoiseDark hover:text-indigo whitespace-nowrap"
        >
          {t(locale, "seeAllExcursionsIn")} {cityLabelIn(city, locale)} →
        </Link>
      </div>
      <div className="relative">
        <div
          role="region"
          aria-label={`${locale === "ru" ? "Экскурсии по городу" : "Excursions in"} ${cityLabel(city, locale)}`}
          tabIndex={0}
          className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2 pr-3 focus-visible:rounded-xl sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 sm:pr-0 lg:grid-cols-3"
        >
          {excursions.map((excursion) => (
            <div key={excursion.slug} className="w-72 flex-shrink-0 snap-start sm:w-auto">
              <ExcursionCard
                excursion={excursion}
                locale={locale}
                rating={reviewStats?.get(excursion.slug)?.average}
                reviewCount={reviewStats?.get(excursion.slug)?.count ?? 0}
              />
            </div>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-plaster to-transparent sm:hidden"
        />
      </div>
    </section>
  );
}
