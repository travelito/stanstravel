import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbNode, graph, pageUrl, transferNode } from "@/lib/schema";
import { isLocale, locales, type Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { localizedAlternates, seoDescription } from "@/lib/seo";
import { getAllTransfers, getTransferBySlug } from "@/lib/data/transfers";
import { ListingImage } from "@/components/ListingImage";
import { ReviewsSection } from "@/components/ReviewsSection";

export async function generateStaticParams() {
  const transfers = await getAllTransfers();
  return locales.flatMap((locale) => transfers.map((tr) => ({ locale, slug: tr.slug })));
}

export async function generateMetadata({
  params,
}: {
  params: { locale: string; slug: string };
}): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const locale = params.locale as Locale;
  const transfer = await getTransferBySlug(params.slug);
  if (!transfer) return {};
  return {
    title: `${transfer.title[locale]} — ${t(locale, "siteName")}`,
    description: seoDescription(transfer.summary[locale]),
    alternates: localizedAlternates(`/transfers/${transfer.slug}`, locale),
    openGraph: {
      title: transfer.title[locale],
      description: transfer.summary[locale],
      images: transfer.photos[0] ? [transfer.photos[0].full] : [],
      locale: locale === "ru" ? "ru_RU" : "en_US",
      type: "website",
    },
  };
}

export default async function TransferDetailPage({
  params,
}: {
  params: { locale: string; slug: string };
}) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const transfer = await getTransferBySlug(params.slug);
  if (!transfer) notFound();

  const jsonLd = graph(
    transferNode({
      locale,
      path: `/transfers/${transfer!.slug}`,
      name: transfer!.title[locale],
      description: transfer!.summary[locale],
      image: transfer!.photos[0]?.full,
      fromCity: transfer!.fromCity,
      toCity: transfer!.toCity,
    }),
    breadcrumbNode([
      { name: t(locale, "navHome"), url: pageUrl(locale) },
      { name: t(locale, "navTransfers"), url: pageUrl(locale, "/transfers") },
      { name: transfer!.title[locale], url: pageUrl(locale, `/transfers/${transfer!.slug}`) },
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
        <Link href={`/${locale}/transfers`} className="hover:text-turquoise">
          {t(locale, "navTransfers")}
        </Link>{" "}
        / {transfer!.title[locale]}
      </nav>
      <div className="relative h-72 w-full rounded-lg overflow-hidden">
        <ListingImage
          src={transfer!.photos[0]?.medium ?? null}
          alt={transfer!.title[locale]}
          sizes="(max-width: 768px) 100vw, 768px"
          priority
        />
      </div>
      <p className="font-mono text-xs text-turquoise uppercase tracking-wide mt-6">
        {transfer!.fromCity} → {transfer!.toCity} · {transfer!.transportType}
      </p>
      <h1 className="font-display text-3xl mt-2">{transfer!.title[locale]}</h1>
      <p className="mt-6 text-ink/90 leading-relaxed">{transfer!.summary[locale]}</p>
      {(transfer!.durationHours > 0 || transfer!.priceUsd > 0) && (
        <div className="flex gap-6 mt-6 font-mono text-sm text-ink/70">
          {transfer!.durationHours > 0 && (
            <span>
              {t(locale, "duration")}: {transfer!.durationHours} {t(locale, "hours")}
            </span>
          )}
          {transfer!.priceUsd > 0 && (
            <span className="text-indigo font-semibold">
              {t(locale, "fromPrice")} ${transfer!.priceUsd}
            </span>
          )}
        </div>
      )}
      <ReviewsSection locale={locale} listingType="transfer" slug={transfer!.slug} />

      <Link
        href={`/${locale}/transfers`}
        className="inline-block mt-10 text-turquoise hover:text-indigo font-mono text-sm"
      >
        ← {t(locale, "transfersTitle")}
      </Link>
    </article>
  );
}
