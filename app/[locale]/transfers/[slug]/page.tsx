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
import { PhotoSlider } from "@/components/PhotoSlider";
import { ReviewsSection } from "@/components/ReviewsSection";
import { whatsappNumber, telegramUsername } from "@/lib/contact";
import { WhatsAppIcon, TelegramIcon } from "@/components/BrandIcons";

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

  const title = transfer.seoTitle[locale] || `${transfer.title[locale]} — ${t(locale, "siteName")}`;
  const description = seoDescription(transfer.seoDescription[locale] || transfer.summary[locale]);

  return {
    title,
    description,
    alternates: localizedAlternates(`/transfers/${transfer.slug}`, locale),
    openGraph: {
      title,
      description,
      images: transfer.photos[0] ? [transfer.photos[0].full] : [`/${locale}/opengraph-image.jpg`],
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
      path: `/transfers/${transfer.slug}`,
      name: transfer.title[locale],
      description: transfer.seoDescription[locale] || transfer.summary[locale],
      image: transfer.photos[0]?.full,
      fromCity: transfer.fromCity,
      toCity: transfer.toCity,
    }),
    breadcrumbNode([
      { name: t(locale, "navHome"), url: pageUrl(locale) },
      { name: t(locale, "navTransfers"), url: pageUrl(locale, "/transfers") },
      { name: transfer.title[locale], url: pageUrl(locale, `/transfers/${transfer.slug}`) },
    ]),
  );

  const sections = transfer.sections[locale] ?? [];

  return (
    <article className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8 sm:py-12">
      <JsonLd data={jsonLd} />
      <nav aria-label="breadcrumb" className="text-sm text-ink/70 mb-6 font-mono">
        <Link href={`/${locale}`} className="hover:text-turquoise">
          {t(locale, "navHome")}
        </Link>{" "}
        /{" "}
        <Link href={`/${locale}/transfers`} className="hover:text-turquoise">
          {t(locale, "navTransfers")}
        </Link>{" "}
        / {transfer.title[locale]}
      </nav>

      {transfer.photos.length > 0 ? (
        <PhotoSlider photos={transfer.photos} alt={transfer.title[locale]} locale={locale} />
      ) : (
        <div className="relative h-72 w-full rounded-lg overflow-hidden">
          <ListingImage src={null} alt={transfer.title[locale]} />
        </div>
      )}

      <p className="font-mono text-xs text-turquoiseDark uppercase tracking-wide mt-6">
        {transfer.fromCity} → {transfer.toCity} · {transfer.transportType}
      </p>
      <h1 className="page-title mt-2">{transfer.title[locale]}</h1>
      <p className="mt-6 text-ink/90 leading-relaxed">{transfer.summary[locale]}</p>

      {(transfer.durationHours > 0 || transfer.priceUsd > 0) && (
        <div className="flex gap-6 mt-6 font-mono text-sm text-ink/70">
          {transfer.durationHours > 0 && (
            <span>
              {t(locale, "duration")}: {transfer.durationHours} {t(locale, "hours")}
            </span>
          )}
          {transfer.priceUsd > 0 && (
            <span className="text-indigo font-semibold">
              {t(locale, "fromPrice")} ${transfer.priceUsd}
            </span>
          )}
        </div>
      )}

      <div className="mt-8 flex flex-wrap gap-3" role="group" aria-label={locale === "ru" ? "Заказать трансфер" : "Book this transfer"}>
        <a
          href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`${t(locale, "bookingGreeting")} ${t(locale, "serviceOrderIntro")} ${transfer.title[locale]}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[#25D366] px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          <WhatsAppIcon size={18} />
          {t(locale, "orderViaWhatsapp")}
        </a>
        <a
          href={`https://t.me/${telegramUsername}?text=${encodeURIComponent(`${t(locale, "bookingGreeting")} ${t(locale, "serviceOrderIntro")} ${transfer.title[locale]}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[#229ED9] px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          <TelegramIcon size={18} />
          {t(locale, "orderViaTelegram")}
        </a>
      </div>

      {sections.length > 0 && (
        <div className="mt-10 space-y-8">
          {sections.map((section, index) => (
            <section key={`${index}-${section.heading}`}>
              <h2 className="font-display text-2xl mb-3">{section.heading}</h2>
              <p className="text-ink/90 leading-relaxed whitespace-pre-line">{section.body}</p>
              {section.subheading && (
                <div className="mt-5">
                  <h3 className="font-display text-xl mb-2">{section.subheading}</h3>
                  {section.subbody && (
                    <p className="text-ink/90 leading-relaxed whitespace-pre-line">{section.subbody}</p>
                  )}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      <ReviewsSection locale={locale} listingType="transfer" slug={transfer.slug} />

      <Link
        href={`/${locale}/transfers`}
        className="inline-block mt-10 text-turquoiseDark hover:text-indigo font-mono text-sm"
      >
        ← {t(locale, "transfersTitle")}
      </Link>
    </article>
  );
}
