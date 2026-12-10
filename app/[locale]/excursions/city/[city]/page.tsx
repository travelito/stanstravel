import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, locales, type Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { cityPagePath, cityPageText } from "@/lib/city-pages";
import { localizedAlternates } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbNode, graph, pageNode, pageUrl } from "@/lib/schema";
import { getAllExcursions, groupExcursionsByCity } from "@/lib/data/excursions";
import { CityFilterTabs } from "@/components/CityFilterTabs";
import { ExcursionSections } from "@/components/ExcursionSections";

type Params = { locale: string; city: string };

export async function generateStaticParams() {
  const cities = Array.from(new Set((await getAllExcursions()).map((e) => e.city)));
  return locales.flatMap((locale) => cities.map((city) => ({ locale, city })));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const locale = params.locale as Locale;
  const text = cityPageText(params.city, locale);
  return {
    title: `${text.title} — ${t(locale, "siteName")}`,
    description: text.description,
    alternates: localizedAlternates(cityPagePath(params.city), locale),
  };
}

export default async function CityExcursionsPage({ params }: { params: Params }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const grouped = groupExcursionsByCity(await getAllExcursions(), locale);
  const section = grouped.find(([city]) => city === params.city);
  // A city without excursions has no page.
  if (!section) notFound();
  const [city, excursions] = section;

  const text = cityPageText(city, locale);
  const path = cityPagePath(city);

  const jsonLd = graph(
    pageNode({
      locale,
      path,
      type: "CollectionPage",
      name: text.title,
      description: text.description,
      items: excursions.map((e) => ({ name: e.title[locale], path: `/excursions/${e.slug}` })),
    }),
    breadcrumbNode([
      { name: t(locale, "navHome"), url: pageUrl(locale) },
      { name: t(locale, "excursionsTitle"), url: pageUrl(locale, "/excursions") },
      { name: text.title, url: pageUrl(locale, path) },
    ]),
  );

  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <JsonLd data={jsonLd} />
      <nav aria-label="breadcrumb" className="text-sm text-ink/70 mb-6 font-mono">
        <Link href={`/${locale}`} className="hover:text-turquoise">
          {t(locale, "navHome")}
        </Link>{" "}
        /{" "}
        <Link href={`/${locale}/excursions`} className="hover:text-turquoise">
          {t(locale, "excursionsTitle")}
        </Link>{" "}
        / {text.title}
      </nav>
      <h1 className="page-title mb-4">{text.title}</h1>
      {text.intro && <p className="mb-8 max-w-2xl text-ink/80">{text.intro}</p>}

      <CityFilterTabs
        cities={grouped.map(([c]) => c)}
        activeCity={city}
        locale={locale}
        basePath={`/${locale}/excursions`}
      />

      <ExcursionSections sections={[section]} locale={locale} showCityHeadings={false} />
    </div>
  );
}
