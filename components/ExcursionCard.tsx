import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { formatHours } from "@/lib/duration";
import type { Excursion } from "@/lib/data/excursions";
import { ListingCard } from "@/components/ListingCard";

export function ExcursionCard({
  excursion,
  locale,
  priority,
  rating,
  reviewCount,
}: {
  excursion: Excursion;
  locale: Locale;
  priority?: boolean;
  rating?: number | null;
  reviewCount?: number;
}) {
  return (
    <ListingCard
      href={`/${locale}/excursions/${excursion.slug}`}
      photos={excursion.photos}
      imageAlt={excursion.title[locale]}
      eyebrow={excursion.city}
      title={excursion.title[locale]}
      duration={formatHours(excursion.durationHours, locale)}
      fromLabel={t(locale, "fromPrice")}
      price={excursion.priceUsd}
      priceUnit={t(locale, excursion.pricingModel === "per_person" ? "perPerson" : "perGroup")}
      priority={priority}
      shareLabel={t(locale, "share")}
      locale={locale}
      summary={excursion.summary[locale]}
      pricingModel={excursion.pricingModel}
      priceTiers={excursion.priceTiers}
      tourType={excursion.tourType}
      included={excursion.included?.[locale] ?? []}
      rating={rating}
      reviewCount={reviewCount}
      compactTitle
      showInfoPanel
    />
  );
}
