import type { Metadata } from "next";
import Link from "next/link";
import { isLocale, locales, type Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { localizedAlternates } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbNode, faqPageNode, graph, pageNode, pageUrl } from "@/lib/schema";
import { getAllTrainTickets } from "@/lib/data/train-tickets";
import { getReviewStats } from "@/lib/data/reviews";
import { notFound } from "next/navigation";
import { FAQSection } from "@/components/FAQSection";
import { getFaqSection } from "@/lib/faqs";
import { fromHeading, groupByDepartureCity } from "@/lib/departure-cities";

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
    title: `${t(locale, "trainTicketsTitle")} — ${t(locale, "siteName")}`,
    description: t(locale, "trainTicketsMetaDescription"),
    alternates: localizedAlternates("/train-tickets", locale),
  };
}

export default async function TrainTicketsPage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const tickets = await getAllTrainTickets();
  const reviewStatsEntries = await Promise.all(
    tickets.map(async (ticket) => [ticket.slug, await getReviewStats({ listingType: "train_ticket", listingSlug: ticket.slug })] as const)
  );
  const reviewStats = new Map(reviewStatsEntries);
  const groups = groupByDepartureCity(tickets, locale);

  const faq = getFaqSection(locale, "trainTickets");

  const jsonLd = graph(
    pageNode({
      locale,
      path: "/train-tickets",
      type: "CollectionPage",
      name: t(locale, "trainTicketsTitle"),
      description: t(locale, "trainTicketsMetaDescription"),
      items: tickets.map((tt) => ({ name: tt.title[locale], path: `/train-tickets/${tt.slug}` })),
    }),
    breadcrumbNode([
      { name: t(locale, "navHome"), url: pageUrl(locale) },
      { name: t(locale, "trainTicketsTitle"), url: pageUrl(locale, "/train-tickets") },
    ]),
    faqPageNode({ locale, path: "/train-tickets", items: faq.items }),
  );

  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <JsonLd data={jsonLd} />
      <nav aria-label="breadcrumb" className="text-sm text-ink/70 mb-6 font-mono">
        <Link href={`/${locale}`} className="hover:text-turquoise">
          {t(locale, "navHome")}
        </Link>{" "}
        / {t(locale, "trainTicketsTitle")}
      </nav>
      <h1 className="page-title mb-4">{t(locale, "trainTicketsTitle")}</h1>
      <p className="mb-8 max-w-3xl text-ink/80 leading-relaxed">{t(locale, "trainTicketsIntro")}</p>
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
      {groups.map(([city, items]) => (
      <section key={city} id={`from-${city}`} className="mb-14 scroll-mt-36">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="font-display text-2xl">{fromHeading(city, locale)}</h2>
        <span className="font-mono text-sm text-ink/60 sm:hidden" aria-hidden="true">{items.length}</span>
      </div>
      {/* Phone: one swipeable row per city, the next card peeks in. Wider screens: grid. */}
      <div className="no-scrollbar -mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto overscroll-x-contain px-6 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {items.map((tt) => {
          const stats = reviewStats.get(tt.slug);
          return (
          <Link
            key={tt.slug}
            href={`/${locale}/train-tickets/${tt.slug}`}
            className="group flex w-[85%] flex-shrink-0 snap-start flex-col border border-ink/10 rounded-lg p-5 bg-white/40 hover:border-turquoise transition-colors sm:w-auto"
          >
            <p className="font-mono text-xs text-turquoiseDark uppercase tracking-wide">
              {tt.fromCity} → {tt.toCity} · {tt.train}
            </p>
            <h3 className="font-display text-lg mt-1">{tt.title[locale]}</h3>
            <p className="text-sm text-ink/70 mt-2">{tt.summary[locale]}</p>
            <div className="mt-3 flex items-center gap-2 text-sm">
              {stats && stats.count > 0 && stats.average !== null ? (
                <>
                  <span className="tracking-tight text-amber-500" aria-label={locale === "ru" ? "Рейтинг" : "Rating"}>★★★★★</span>
                  <span className="font-semibold text-ink">{stats.average.toFixed(1)}</span>
                  <span className="text-ink/55">({stats.count} {locale === "ru" ? "отзывов" : "reviews"})</span>
                </>
              ) : <span className="text-xs text-ink/50">{locale === "ru" ? "Пока без отзывов" : "No reviews yet"}</span>}
            </div>
            {(tt.durationHours > 0 || tt.priceUsd > 0) && (
              <div className="flex justify-between mt-4 font-mono text-sm">
                <span>{tt.durationHours > 0 && `${tt.durationHours} ${t(locale, "hours")}`}</span>
                {tt.priceUsd > 0 && (
                  <span className="text-indigo font-semibold">
                    {t(locale, "fromPrice")} ${tt.priceUsd}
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
          );
        })}
      </div>
      </section>
      ))}
      <p className="text-sm text-ink/70">
        {t(locale, "trainTicketsCarPrompt")}{" "}
        <Link href={`/${locale}/transfers`} className="text-turquoiseDark hover:text-indigo">
          {t(locale, "transfersTitle")}
        </Link>
      </p>
      <FAQSection section={faq} />
    </div>
  );
}
