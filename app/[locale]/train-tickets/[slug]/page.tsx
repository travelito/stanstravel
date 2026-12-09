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
import { whatsappNumber, telegramUsername } from "@/lib/contact";
import { WhatsAppIcon, TelegramIcon } from "@/components/BrandIcons";

export async function generateStaticParams() {
  const tickets = await getAllTrainTickets();
  return locales.flatMap((locale) => tickets.map((ticket) => ({ locale, slug: ticket.slug })));
}

export async function generateMetadata({ params }: { params: { locale: string; slug: string } }): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const locale = params.locale as Locale;
  const ticket = await getTrainTicketBySlug(params.slug);
  if (!ticket) return {};
  const title = ticket.seoTitle[locale] || `${ticket.title[locale]} — ${t(locale, "siteName")}`;
  const description = seoDescription(ticket.seoDescription[locale] || ticket.summary[locale]);
  return {
    title,
    description,
    alternates: localizedAlternates(`/train-tickets/${ticket.slug}`, locale),
    openGraph: { title, description, images: [`/${locale}/opengraph-image.jpg`], locale: locale === "ru" ? "ru_RU" : "en_US", type: "website" },
  };
}

export default async function TrainTicketDetailPage({ params }: { params: { locale: string; slug: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const ticket = await getTrainTicketBySlug(params.slug);
  if (!ticket) notFound();
  const sections = ticket.sections[locale] ?? [];
  const description = ticket.seoDescription[locale] || ticket.summary[locale];

  const jsonLd = graph(
    trainTripNode({
      locale,
      path: `/train-tickets/${ticket.slug}`,
      name: ticket.title[locale],
      description,
      train: ticket.train,
      fromCity: ticket.fromCity,
      toCity: ticket.toCity,
    }),
    breadcrumbNode([
      { name: t(locale, "navHome"), url: pageUrl(locale) },
      { name: t(locale, "navTrainTickets"), url: pageUrl(locale, "/train-tickets") },
      { name: ticket.title[locale], url: pageUrl(locale, `/train-tickets/${ticket.slug}`) },
    ]),
  );

  return (
    <article className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8 sm:py-12">
      <JsonLd data={jsonLd} />
      <nav aria-label="breadcrumb" className="text-sm text-ink/70 mb-6 font-mono">
        <Link href={`/${locale}`} className="hover:text-turquoise">{t(locale, "navHome")}</Link>{" "}/{" "}
        <Link href={`/${locale}/train-tickets`} className="hover:text-turquoise">{t(locale, "navTrainTickets")}</Link>{" "}
        / {ticket.title[locale]}
      </nav>
      <p className="font-mono text-xs text-turquoiseDark uppercase tracking-wide">
        {ticket.fromCity} → {ticket.toCity} · {ticket.train}
      </p>
      <h1 className="page-title mt-2">{ticket.title[locale]}</h1>
      <p className="mt-6 text-ink/90 leading-relaxed">{ticket.summary[locale]}</p>
      {(ticket.durationHours > 0 || ticket.priceUsd > 0) && (
        <div className="flex gap-6 mt-6 font-mono text-sm text-ink/70">
          {ticket.durationHours > 0 && <span>{t(locale, "duration")}: {ticket.durationHours} {t(locale, "hours")}</span>}
          {ticket.priceUsd > 0 && <span className="text-indigo font-semibold">{t(locale, "fromPrice")} ${ticket.priceUsd}</span>}
        </div>
      )}
      <div className="mt-8 flex flex-wrap gap-3" role="group" aria-label={locale === "ru" ? "Заказать билет на поезд" : "Book this train ticket"}>
        <a
          href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`${t(locale, "bookingGreeting")} ${t(locale, "serviceOrderIntro")} ${ticket.title[locale]}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[#25D366] px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          <WhatsAppIcon size={18} />
          {t(locale, "orderViaWhatsapp")}
        </a>
        <a
          href={`https://t.me/${telegramUsername}?text=${encodeURIComponent(`${t(locale, "bookingGreeting")} ${t(locale, "serviceOrderIntro")} ${ticket.title[locale]}`)}`}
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
                  {section.subbody && <p className="text-ink/90 leading-relaxed whitespace-pre-line">{section.subbody}</p>}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
      <ReviewsSection locale={locale} listingType="train_ticket" slug={ticket.slug} />
      <Link href={`/${locale}/train-tickets`} className="inline-block mt-10 text-turquoiseDark hover:text-indigo font-mono text-sm">
        ← {t(locale, "trainTicketsTitle")}
      </Link>
    </article>
  );
}
