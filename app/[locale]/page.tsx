import Link from "next/link";
import type { Metadata } from "next";
import { isLocale, locales, type Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { localizedAlternates } from "@/lib/seo";
import { getAllTours, groupToursByCity } from "@/lib/data/tours";
import { getReviewStats } from "@/lib/data/reviews";
import { getAllExcursions, groupExcursionsByCity } from "@/lib/data/excursions";
import { CityExcursionRow } from "@/components/CityExcursionRow";
import { CityTourRow } from "@/components/CityTourRow";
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
  const toursByCity = groupToursByCity(tours, locale);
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

      {toursByCity.map(([city, items]) => (
        <CityTourRow
          key={city}
          city={city}
          tours={items.slice(0, 3)}
          locale={locale}
          reviewStats={tourStats}
          priorityTourSlug={city === toursByCity[0]?.[0] ? items[0]?.slug : undefined}
        />
      ))}

      {excursionsByCity.map(([city, items]) => (
        <CityExcursionRow key={city} city={city} excursions={items.slice(0, 3)} locale={locale} reviewStats={excursionStats} />
      ))}

      <HomeReviews locale={locale} />
    </div>
  );
}
