import Link from "next/link";
import type { Metadata } from "next";
import { isLocale, locales, type Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { localizedAlternates } from "@/lib/seo";
import { getAllTours } from "@/lib/data/tours";
import { getReviewStats } from "@/lib/data/reviews";
import { getAllExcursions, groupExcursionsByCity } from "@/lib/data/excursions";
import { TourCard } from "@/components/TourCard";
import { CityExcursionRow } from "@/components/CityExcursionRow";
import { HomeReviews } from "@/components/HomeReviews";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { graph, organizationNode, websiteNode } from "@/lib/schema";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: { locale: string };
}): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const locale = params.locale as Locale;
  const tours = await getAllTours();
  const socialImage = tours.find((tour) => tour.photos[0]?.full)?.photos[0]?.full;

  return {
    title: `${t(locale, "siteName")} — ${t(locale, "tagline")}`,
    description: t(locale, "heroSubtitle"),
    alternates: localizedAlternates("", locale),
    openGraph: {
      title: `${t(locale, "siteName")} — ${t(locale, "tagline")}`,
      description: t(locale, "heroSubtitle"),
      ...(socialImage ? { images: [{ url: socialImage }] } : {}),
      locale: locale === "ru" ? "ru_RU" : "en_US",
      type: "website",
    },
  };
}

export default async function HomePage({
  params,
}: {
  params: { locale: string };
}) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const [tours, excursions] = await Promise.all([getAllTours(), getAllExcursions()]);
  const [tourStatsEntries, excursionStatsEntries] = await Promise.all([
    Promise.all(tours.map(async (tour) => [tour.slug, await getReviewStats({ listingType: "tour", listingSlug: tour.slug })] as const)),
    Promise.all(excursions.map(async (excursion) => [excursion.slug, await getReviewStats({ listingType: "excursion", listingSlug: excursion.slug })] as const)),
  ]);
  const tourStats = new Map(tourStatsEntries);
  const excursionStats = new Map(excursionStatsEntries);
  const excursionsByCity = groupExcursionsByCity(excursions, locale);

  const jsonLd = graph(organizationNode(locale), websiteNode(locale));

  return (
    <div className="mx-auto max-w-7xl px-6">
      <JsonLd data={jsonLd} />

      <section className="pt-10 pb-8 flex flex-col items-center text-center gap-4">
        <h1 className="page-title max-w-2xl">{t(locale, "heroTitle")}</h1>
        <p className="max-w-2xl font-body text-base leading-relaxed text-ink/75 sm:text-lg">{t(locale, "heroSubtitle")}</p>
        <Link
          href={`/${locale}/tours`}
          className="inline-block bg-indigo text-plaster px-6 py-3 rounded-md font-body hover:bg-turquoise transition-colors"
        >
          {t(locale, "heroCta")}
        </Link>
      </section>

      <section className="py-12">
        <h2 className="font-display text-2xl mb-6">{t(locale, "toursTitle")}</h2>
        <div
          role="region"
          aria-label={t(locale, "toursTitle")}
          tabIndex={0}
          className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2 pr-3 focus-visible:rounded-xl sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 sm:pr-0 lg:grid-cols-3"
        >
          {tours.map((tour, i) => {
            const stats = tourStats.get(tour.slug);
            return (
            <div key={tour.slug} className="w-72 flex-shrink-0 snap-start sm:w-auto">
              <TourCard tour={tour} locale={locale} priority={i === 0} rating={stats?.average} reviewCount={stats?.count ?? 0} />
            </div>
            );
          })}
        </div>
        <div className="mt-6 flex justify-center">
          <Link
            href={`/${locale}/tours`}
            className="font-mono text-sm text-turquoiseDark hover:text-indigo whitespace-nowrap"
          >
            {t(locale, "backToTours")} →
          </Link>
        </div>
      </section>

      {excursionsByCity.map(([city, items]) => (
        <CityExcursionRow key={city} city={city} excursions={items} locale={locale} reviewStats={excursionStats} />
      ))}

      <HomeReviews locale={locale} />
    </div>
  );
}
