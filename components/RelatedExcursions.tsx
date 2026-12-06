import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { cityLabelIn } from "@/lib/cities";
import type { Excursion } from "@/lib/data/excursions";
import { ExcursionCard } from "@/components/ExcursionCard";

// Other excursions in the same city as the one being viewed (up to 3).
// They are the ones that follow the current excursion in the list (wrapping
// around), so every excursion gets internal links, not just the first few.
// Renders nothing when the city has no other excursions.
export function RelatedExcursions({
  current,
  all,
  locale,
}: {
  current: Excursion;
  all: Excursion[];
  locale: Locale;
}) {
  const sameCity = all.filter((e) => e.city === current.city);
  const start = sameCity.findIndex((e) => e.slug === current.slug);
  const ordered = [...sameCity.slice(start + 1), ...sameCity.slice(0, Math.max(start, 0))];
  const related = ordered.slice(0, 3);
  if (related.length === 0) return null;

  return (
    <section className="mt-14">
      <h2 className="font-display text-2xl mb-6">
        {t(locale, "relatedExcursionsIn")} {cityLabelIn(current.city, locale)}
      </h2>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {related.map((excursion) => (
          <ExcursionCard key={excursion.slug} excursion={excursion} locale={locale} />
        ))}
      </div>
    </section>
  );
}
