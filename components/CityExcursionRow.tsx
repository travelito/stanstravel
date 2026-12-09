import Link from "next/link";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { cityLabel, cityLabelIn } from "@/lib/cities";
import type { Excursion } from "@/lib/data/excursions";
import { ExcursionCard } from "@/components/ExcursionCard";

export function CityExcursionRow({
  city,
  excursions,
  locale,
}: {
  city: string;
  excursions: Excursion[];
  locale: Locale;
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
      <div
        role="region"
        aria-label={`${locale === "ru" ? "Экскурсии по городу" : "Excursions in"} ${cityLabel(city, locale)}`}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {excursions.map((excursion) => (
          <div key={excursion.slug} className="min-w-0">
            <ExcursionCard excursion={excursion} locale={locale} />
          </div>
        ))}
      </div>
    </section>
  );
}
