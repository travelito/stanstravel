import type { Metadata } from "next";
import { isLocale, locales, type Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { cityPagePath } from "@/lib/city-pages";
import { localizedAlternates } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbNode, faqPageNode, graph, pageNode, pageUrl } from "@/lib/schema";
import { getAllExcursions, groupExcursionsByCity } from "@/lib/data/excursions";
import { ExcursionSections } from "@/components/ExcursionSections";
import { CityFilterTabs } from "@/components/CityFilterTabs";
import { notFound, permanentRedirect } from "next/navigation";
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

  // City filters used to live at ?city=<city>; each city now has its own page.
  // An unknown city is a real 404, not a copy of the full list.
  const requestedCity = searchParams.city;
  if (requestedCity) {
    if (!cityOrder.includes(requestedCity)) notFound();
    permanentRedirect(`/${locale}${cityPagePath(requestedCity)}`);
  }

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
        activeCity={null}
        locale={locale}
        basePath={`/${locale}/excursions`}
      />

      <ExcursionSections sections={grouped} locale={locale} />
      <FAQSection section={faq} />
    </div>
  );
}
