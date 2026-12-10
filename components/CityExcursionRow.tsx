import Link from "next/link";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { cityLabel, cityLabelIn } from "@/lib/cities";
import { cityPagePath } from "@/lib/city-pages";
import type { Excursion } from "@/lib/data/excursions";
import type { ReviewStats } from "@/lib/data/reviews";
import { ExcursionCard } from "@/components/ExcursionCard";
import { HorizontalCardScroller } from "@/components/HorizontalCardScroller";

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
          href={`/${locale}${cityPagePath(city)}`}
          className="font-mono text-sm text-turquoiseDark hover:text-indigo whitespace-nowrap"
        >
          {t(locale, "seeAllExcursionsIn")} {cityLabelIn(city, locale)} →
        </Link>
      </div>
      <HorizontalCardScroller
        ariaLabel={`${locale === "ru" ? "Экскурсии по городу" : "Excursions in"} ${cityLabel(city, locale)}`}
        previousLabel={locale === "ru" ? "Предыдущие экскурсии" : "Previous excursions"}
        nextLabel={locale === "ru" ? "Следующие экскурсии" : "Next excursions"}
      >
        {excursions.map((excursion) => (
          <div key={excursion.slug} className="w-72 flex-shrink-0 snap-start lg:w-[calc((100%-3rem)/4)]">
            <ExcursionCard
              excursion={excursion}
              locale={locale}
              rating={reviewStats?.get(excursion.slug)?.average}
              reviewCount={reviewStats?.get(excursion.slug)?.count ?? 0}
            />
          </div>
        ))}
      </HorizontalCardScroller>
    </section>
  );
}
