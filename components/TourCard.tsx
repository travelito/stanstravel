import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { formatDuration } from "@/lib/duration";
import type { Tour } from "@/lib/data/tours";
import { ListingCard } from "@/components/ListingCard";

export function TourCard({
  tour,
  locale,
  priority,
  rating,
  reviewCount,
}: {
  tour: Tour;
  locale: Locale;
  priority?: boolean;
  rating?: number | null;
  reviewCount?: number;
}) {
  return (
    <ListingCard
      href={`/${locale}/tours/${tour.slug}`}
      photos={tour.photos}
      imageAlt={tour.title[locale]}
      eyebrow={tour.city}
      title={tour.title[locale]}
      duration={formatDuration(tour.duration, locale)}
      fromLabel={t(locale, "fromPrice")}
      price={tour.priceUsd}
      priceUnit={t(locale, tour.pricingModel === "per_person" ? "perPerson" : "perGroup")}
      priority={priority}
      shareLabel={t(locale, "share")}
      locale={locale}
      summary={tour.summary[locale]}
      pricingModel={tour.pricingModel}
      priceTiers={tour.priceTiers}
      tourType={tour.tourType}
      included={tour.included?.[locale] ?? []}
      rating={rating}
      reviewCount={reviewCount}
      compactTitle
      showInfoPanel
      listingKind="tour"
    />
  );
}
