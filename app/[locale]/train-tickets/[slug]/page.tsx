import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbNode, graph, pageUrl, trainTripNode } from "@/lib/schema";
import { isLocale, locales, type Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { localizedAlternates, seoDescription } from "@/lib/seo";
import { getAllTrainTickets, getTrainTicketBySlug } from "@/lib/data/train-tickets";
import { ReviewsSection } from "@/components/ReviewsSection";

export async function generateStaticParams() {
  const tickets = await getAllTrainTickets();
  return locales.flatMap((locale) => tickets.map((tt) => ({ locale, slug: tt.slug })));
}

export async function generateMetadata({
  params,
}: {
  params: { locale: string; slug: string };
}): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const locale = params.locale as Locale;
  const ticket = await getTrainTicketBySlug(params.slug);
  if (!ticket) return {};
  return {
    title: `${ticket.title[locale]} — ${t(locale, "siteName")}`,
    description: seoDescription(ticket.summary[locale]),
    alternates: localizedAlternates(`/train-tickets/${ticket.slug}`, locale),
  };
}

export default async function TrainTicketDetailPage({
  params,
}: {
  params: { locale: string; slug: string };
}) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const ticket = await getTrainTicketBySlug(params.slug);
  if (!ticket) notFound();

  const jsonLd = graph(
    trainTripNode({
      locale,
      path: `/train-tickets/${ticket!.slug}`,
      name: ticket!.title[locale],
      description: ticket!.summary[locale],
      train: ticket!.train,
    }),
    breadcrumbNode([
      { name: t(locale, "navHome"), url: pageUrl(locale) },
      { name: t(locale, "navTrainTickets"), url: pageUrl(locale, "/train-tickets") },
      { name: ticket!.title[locale], url: pageUrl(locale, `/train-tickets/${ticket!.slug}`) },
    ]),
  );

  return (
    <article className="mx-auto max-w-3xl px-6 py-16">
      <JsonLd data={jsonLd} />
      <nav aria-label="breadcrumb" className="text-sm text-ink/50 mb-6 font-mono">
        <Link href={`/${locale}`} className="hover:text-turquoise">
          {t(locale, "navHome")}
        </Link>{" "}
        /{" "}
        <Link href={`/${locale}/train-tickets`} className="hover:text-turquoise">
          {t(locale, "navTrainTickets")}
        </Link>{" "}
        / {ticket!.title[locale]}
      </nav>
      <p className="font-mono text-xs text-turquoise uppercase tracking-wide">
        {ticket!.fromCity} → {ticket!.toCity} · {ticket!.train}
      </p>
      <h1 className="font-display text-3xl mt-2">{ticket!.title[locale]}</h1>
      <p className="mt-6 text-ink/90 leading-relaxed">{ticket!.summary[locale]}</p>
      {(ticket!.durationHours > 0 || ticket!.priceUsd > 0) && (
        <div className="flex gap-6 mt-6 font-mono text-sm text-ink/70">
          {ticket!.durationHours > 0 && (
            <span>
              {t(locale, "duration")}: {ticket!.durationHours} {t(locale, "hours")}
            </span>
          )}
          {ticket!.priceUsd > 0 && (
            <span className="text-indigo font-semibold">
              {t(locale, "fromPrice")} ${ticket!.priceUsd}
            </span>
          )}
        </div>
      )}
      <ReviewsSection locale={locale} listingType="train_ticket" slug={ticket!.slug} />

      <Link
        href={`/${locale}/train-tickets`}
        className="inline-block mt-10 text-turquoise hover:text-indigo font-mono text-sm"
      >
        ← {t(locale, "trainTicketsTitle")}
      </Link>
    </article>
  );
}
