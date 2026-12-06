import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import type { Tour } from "@/lib/data/tours";
import { TourCard } from "@/components/TourCard";

// Other tours (up to 3) shown under the tour being viewed: the ones that
// follow the current tour in the list (wrapping around), so every tour gets
// internal links, not just the first few.
// Renders nothing when there are no other tours.
export function RelatedTours({
  current,
  all,
  locale,
}: {
  current: Tour;
  all: Tour[];
  locale: Locale;
}) {
  const start = all.findIndex((tour) => tour.slug === current.slug);
  const ordered = [...all.slice(start + 1), ...all.slice(0, Math.max(start, 0))];
  const related = ordered.slice(0, 3);
  if (related.length === 0) return null;

  return (
    <section className="mt-14">
      <h2 className="font-display text-2xl mb-6">{t(locale, "relatedToursTitle")}</h2>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {related.map((tour) => (
          <TourCard key={tour.slug} tour={tour} locale={locale} />
        ))}
      </div>
    </section>
  );
}
