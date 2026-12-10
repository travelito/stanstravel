import type { Metadata } from "next";
import { isLocale, locales, type Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { localizedAlternates } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbNode, faqPageNode, graph, pageNode, pageUrl } from "@/lib/schema";
import { getAllTours } from "@/lib/data/tours";
import { getReviewStats } from "@/lib/data/reviews";
import { TourCard } from "@/components/TourCard";
import { PhoneSwipeRow } from "@/components/PhoneSwipeRow";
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
    title: `${t(locale, "toursTitle")} — ${t(locale, "siteName")}`,
    description: t(locale, "toursMetaDescription"),
    alternates: localizedAlternates("/tours", locale),
  };
}

export default async function ToursPage({
  params,
  searchParams,
}: {
  params: { locale: string };
  searchParams?: { city?: string };
}) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const tours = await getAllTours();
  const visibleTours = searchParams?.city
    ? tours.filter((tour) => tour.city === searchParams.city)
    : tours;

  const reviewStatsEntries = await Promise.all(
    tours.map(async (tour) => {
      const stats = await getReviewStats({ listingType: "tour", listingSlug: tour.slug });
      return [tour.slug, stats] as const;
    })
  );
  const reviewStats = new Map(reviewStatsEntries);

  const faq = getFaqSection(locale, "tours");

  const jsonLd = graph(
    pageNode({
      locale,
      path: "/tours",
      type: "CollectionPage",
      name: t(locale, "toursTitle"),
      description: t(locale, "toursMetaDescription"),
      items: tours.map((tour) => ({ name: tour.title[locale], path: `/tours/${tour.slug}` })),
    }),
    breadcrumbNode([
      { name: t(locale, "navHome"), url: pageUrl(locale) },
      { name: t(locale, "toursTitle"), url: pageUrl(locale, "/tours") },
    ]),
    faqPageNode({ locale, path: "/tours", items: faq.items }),
  );

  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <JsonLd data={jsonLd} />
      <nav aria-label="breadcrumb" className="text-sm text-ink/70 mb-6 font-mono">
        <a href={`/${locale}`} className="hover:text-turquoise">
          {t(locale, "navHome")}
        </a>{" "}
        / {t(locale, "toursTitle")}
      </nav>
      <h1 className="page-title mb-8">{t(locale, "toursTitle")}</h1>
      <h2 className="sr-only">{t(locale, "toursListHeading")}</h2>
      <PhoneSwipeRow
        expandLabel={`${locale === "ru" ? "Показать все туры" : "Show all tours"} (${visibleTours.length})`}
        collapseLabel={locale === "ru" ? "Свернуть список" : "Show fewer"}
      >
        {visibleTours.map((tour, i) => {
          const stats = reviewStats.get(tour.slug);
          return (
            <TourCard
              key={tour.slug}
              tour={tour}
              locale={locale}
              priority={i === 0}
              rating={stats?.average}
              reviewCount={stats?.count ?? 0}
            />
          );
        })}
      </PhoneSwipeRow>
      <FAQSection section={faq} />
    </div>
  );
}
