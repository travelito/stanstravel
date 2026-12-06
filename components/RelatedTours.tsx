import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import type { Tour } from "@/lib/data/tours";
import { TourCard } from "@/components/TourCard";

// Other tours (up to 3) shown under the tour being viewed.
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
  const related = all.filter((tour) => tour.slug !== current.slug).slice(0, 3);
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
