import type { Metadata } from "next";
import { isLocale, locales, type Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { cityLabel } from "@/lib/cities";
import { localizedAlternates } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbNode, faqPageNode, graph, pageNode, pageUrl } from "@/lib/schema";
import { getAllExcursions, groupExcursionsByCity } from "@/lib/data/excursions";
import { getReviewStats } from "@/lib/data/reviews";
import { ExcursionCard } from "@/components/ExcursionCard";
import { CityFilterTabs } from "@/components/CityFilterTabs";
import { notFound } from "next/navigation";
import { FAQSection } from "@/components/FAQSection";
import { getFaqSection } from "@/lib/faqs";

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
  return {
    title: `${t(locale, "excursionsTitle")} — ${t(locale, "siteName")}`,
    description: t(locale, "excursionsMetaDescription"),
    alternates: localizedAlternates("/excursions", locale),
  };
}

export default async function ExcursionsPage({
  params,
  searchParams,
}: {
  params: { locale: string };
  searchParams: { city?: string };
}) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const allExcursions = await getAllExcursions();
  const grouped = groupExcursionsByCity(allExcursions, locale);
  const cityOrder = grouped.map(([city]) => city);

  const requestedCity = searchParams.city;
  // An unknown city in the URL (?city=zzz) is a real 404, not a copy of the full list.
  if (requestedCity && !cityOrder.includes(requestedCity)) notFound();
  const activeCity = requestedCity || null;
  const sections = activeCity ? grouped.filter(([city]) => city === activeCity) : grouped;

  const reviewStatsEntries = await Promise.all(
    allExcursions.map(async (excursion) => {
      const stats = await getReviewStats({ listingType: "excursion", listingSlug: excursion.slug });
      return [excursion.slug, stats] as const;
    })
  );
  const reviewStats = new Map(reviewStatsEntries);

  const faq = getFaqSection(locale, "excursions");

  const jsonLd = graph(
    pageNode({
      locale,
      path: "/excursions",
      type: "CollectionPage",
      name: t(locale, "excursionsTitle"),
      description: t(locale, "excursionsMetaDescription"),
      items: allExcursions.map((e) => ({ name: e.title[locale], path: `/excursions/${e.slug}` })),
    }),
    breadcrumbNode([
      { name: t(locale, "navHome"), url: pageUrl(locale) },
      { name: t(locale, "excursionsTitle"), url: pageUrl(locale, "/excursions") },
    ]),
    faqPageNode({ locale, path: "/excursions", items: faq.items }),
  );

  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <JsonLd data={jsonLd} />
      <nav aria-label="breadcrumb" className="text-sm text-ink/70 mb-6 font-mono">
        <a href={`/${locale}`} className="hover:text-turquoise">
          {t(locale, "navHome")}
        </a>{" "}
        / {t(locale, "excursionsTitle")}
      </nav>
      <h1 className="page-title mb-8">{t(locale, "excursionsTitle")}</h1>

      <CityFilterTabs
        cities={cityOrder}
        activeCity={activeCity}
        locale={locale}
        basePath={`/${locale}/excursions`}
      />

      {sections.map(([city, items], sectionIndex) => (
        <div key={city} className="mb-14">
          <h2 className="font-display text-2xl mb-6">{cityLabel(city, locale)}</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((excursion, itemIndex) => {
              const stats = reviewStats.get(excursion.slug);
              return (
                <ExcursionCard
                  key={excursion.slug}
                  excursion={excursion}
                  locale={locale}
                  priority={sectionIndex === 0 && itemIndex === 0}
                  rating={stats?.average}
                  reviewCount={stats?.count ?? 0}
                />
              );
            })}
          </div>
        </div>
      ))}
      <FAQSection section={faq} />
    </div>
  );
}
