import type { Metadata } from "next";
import Link from "next/link";
import { isLocale, locales, type Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { localizedAlternates } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbNode, faqPageNode, graph, pageNode, pageUrl } from "@/lib/schema";
import { getAllTransfers } from "@/lib/data/transfers";
import { getReviewStats } from "@/lib/data/reviews";
import { notFound } from "next/navigation";
import { FAQSection } from "@/components/FAQSection";
import { getFaqSection } from "@/lib/faqs";
import { ListingImage } from "@/components/ListingImage";
import { PhotoSlider } from "@/components/PhotoSlider";
import { CITY_LABELS, cityLabel } from "@/lib/cities";
import type { Transfer } from "@/lib/data/transfers";

// Russian needs the genitive after «Из».
const FROM_CITY_RU: Record<string, string> = {
  samarkand: "Самарканда",
  bukhara: "Бухары",
  tashkent: "Ташкента",
  khiva: "Хивы",
};

function fromHeading(city: string, locale: Locale): string {
  if (locale === "en") return `From ${cityLabel(city, locale)}`;
  return `Из ${FROM_CITY_RU[city] ?? cityLabel(city, locale)}`;
}

// Cities go in a fixed order. Inside a city: airport pickups, then routes to
// the main cities, then the other places.
function groupByDepartureCity(transfers: Transfer[], locale: Locale): [string, Transfer[]][] {
  const order = Object.keys(CITY_LABELS);
  const rank = (city: string) => {
    const index = order.indexOf(city.toLowerCase());
    return index === -1 ? order.length : index;
  };
  const groups = new Map<string, Transfer[]>();
  for (const transfer of transfers) {
    // «Tashkent Airport» belongs to Tashkent.
    const city = transfer.fromCity.trim().toLowerCase().replace(/ airport$/, "");
    groups.set(city, [...(groups.get(city) ?? []), transfer]);
  }
  for (const items of Array.from(groups.values())) {
    const fromAirport = (transfer: Transfer) => Number(/ airport$/i.test(transfer.fromCity.trim()));
    items.sort(
      (a, b) =>
        fromAirport(b) - fromAirport(a) ||
        rank(a.toCity) - rank(b.toCity) ||
        a.title[locale].localeCompare(b.title[locale], locale)
    );
  }
  return Array.from(groups.entries()).sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b));
}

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
    title: `${t(locale, "transfersTitle")} — ${t(locale, "siteName")}`,
    description: t(locale, "transfersMetaDescription"),
    alternates: localizedAlternates("/transfers", locale),
  };
}

export default async function TransfersPage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const transfers = await getAllTransfers();
  const reviewStatsEntries = await Promise.all(
    transfers.map(async (transfer) => [transfer.slug, await getReviewStats({ listingType: "transfer", listingSlug: transfer.slug })] as const)
  );
  const reviewStats = new Map(reviewStatsEntries);
  const groups = groupByDepartureCity(transfers, locale);

  const faq = getFaqSection(locale, "transfers");

  const jsonLd = graph(
    pageNode({
      locale,
      path: "/transfers",
      type: "CollectionPage",
      name: t(locale, "transfersTitle"),
      description: t(locale, "transfersMetaDescription"),
      items: transfers.map((tr) => ({ name: tr.title[locale], path: `/transfers/${tr.slug}` })),
    }),
    breadcrumbNode([
      { name: t(locale, "navHome"), url: pageUrl(locale) },
      { name: t(locale, "transfersTitle"), url: pageUrl(locale, "/transfers") },
    ]),
    faqPageNode({ locale, path: "/transfers", items: faq.items }),
  );

  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <JsonLd data={jsonLd} />
      <nav aria-label="breadcrumb" className="text-sm text-ink/70 mb-6 font-mono">
        <Link href={`/${locale}`} className="hover:text-turquoise">
          {t(locale, "navHome")}
        </Link>{" "}
        / {t(locale, "transfersTitle")}
      </nav>
      <h1 className="page-title mb-4">{t(locale, "transfersTitle")}</h1>
      <p className="mb-8 max-w-3xl text-ink/80 leading-relaxed">{t(locale, "transfersIntro")}</p>
      <nav aria-label={locale === "ru" ? "Город отправления" : "Departure city"} className="mb-10 flex flex-wrap gap-2">
        {groups.map(([city]) => (
          <a
            key={city}
            href={`#from-${city}`}
            className="rounded-full border border-ink/15 bg-white/60 px-4 py-2 text-sm font-semibold text-ink hover:border-turquoise hover:text-turquoiseDark"
          >
            {fromHeading(city, locale)}
          </a>
        ))}
      </nav>
      {groups.map(([city, items], groupIndex) => (
      <section key={city} id={`from-${city}`} className="mb-14 scroll-mt-36">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="font-display text-2xl">{fromHeading(city, locale)}</h2>
        <span className="font-mono text-sm text-ink/60 sm:hidden" aria-hidden="true">{items.length}</span>
      </div>
      {/* Phone: one swipeable row per city, the next card peeks in. Wider screens: grid. */}
      <div className="no-scrollbar -mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto overscroll-x-contain px-6 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {items.map((tr, i) => {
          const stats = reviewStats.get(tr.slug);
          return (
          <div
            key={tr.slug}
            className="flex w-[85%] flex-shrink-0 snap-start flex-col overflow-hidden border border-ink/10 rounded-lg bg-white/40 hover:border-turquoise transition-colors sm:w-auto"
          >
            {tr.photos.length > 0 ? (
              <PhotoSlider
                photos={tr.photos}
                alt={tr.title[locale]}
                locale={locale}
                href={`/${locale}/transfers/${tr.slug}`}
                priority={groupIndex === 0 && i === 0}
              />
            ) : (
              <Link href={`/${locale}/transfers/${tr.slug}`} className="relative block aspect-[4/3] w-full">
                <ListingImage src={null} alt={tr.title[locale]} />
              </Link>
            )}
            <Link href={`/${locale}/transfers/${tr.slug}`} className="group flex flex-1 flex-col p-5">
              <p className="font-mono text-xs text-turquoiseDark uppercase tracking-wide">
                {tr.fromCity} → {tr.toCity} · {tr.transportType}
              </p>
              <h3 className="font-display text-lg mt-1">{tr.title[locale]}</h3>
              <p className="text-sm text-ink/70 mt-2">{tr.summary[locale]}</p>
              <div className="mt-3 flex items-center gap-2 text-sm">
                {stats && stats.count > 0 && stats.average !== null ? (
                  <>
                    <span className="tracking-tight text-amber-500" aria-label={locale === "ru" ? "Рейтинг" : "Rating"}>★★★★★</span>
                    <span className="font-semibold text-ink">{stats.average.toFixed(1)}</span>
                    <span className="text-ink/55">({stats.count} {locale === "ru" ? "отзывов" : "reviews"})</span>
                  </>
                ) : <span className="text-xs text-ink/50">{locale === "ru" ? "Пока без отзывов" : "No reviews yet"}</span>}
              </div>
              {(tr.durationHours > 0 || tr.priceUsd > 0) && (
                <div className="flex justify-between mt-4 font-mono text-sm">
                  <span>{tr.durationHours > 0 && `${tr.durationHours} ${t(locale, "hours")}`}</span>
                  {tr.priceUsd > 0 && (
                    <span className="text-indigo font-semibold">
                      {t(locale, "fromPrice")} ${tr.priceUsd}
                    </span>
                  )}
                </div>
              )}
              {/* Shows that the card opens a page with more details. */}
              <span className="mt-auto block pt-4">
                <span className="block rounded-lg bg-turquoiseDark px-4 py-3 text-center text-sm font-semibold text-white transition-colors group-hover:bg-indigo">
                  {locale === "ru" ? "Подробно" : "Details"}
                </span>
              </span>
            </Link>
          </div>
          );
        })}
      </div>
      </section>
      ))}
      <p className="text-sm text-ink/70">
        {t(locale, "transfersTrainPrompt")}{" "}
        <Link href={`/${locale}/train-tickets`} className="text-turquoiseDark hover:text-indigo">
          {t(locale, "trainTicketsTitle")}
        </Link>
      </p>
      <FAQSection section={faq} />
    </div>
  );
}
