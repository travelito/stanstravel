import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import Link from "next/link";
import { phone, whatsappNumber, telegramUsername } from "@/lib/contact";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export function Footer({ locale }: { locale: Locale }) {
  const isRu = locale === "ru";
  const exploreLinks = [
    { href: `/${locale}/tours`, label: t(locale, "navTours") },
    { href: `/${locale}/excursions`, label: t(locale, "navExcursions") },
    { href: `/${locale}/transfers`, label: t(locale, "navTransfers") },
    { href: `/${locale}/train-tickets`, label: t(locale, "navTrainTickets") },
  ];
  const companyLinks = [
    { href: `/${locale}/about`, label: t(locale, "navAbout") },
    { href: `/${locale}/reviews`, label: t(locale, "reviewsTitle") },
  ];

  return (
    <footer className="mt-20 bg-[#17243a] text-white/75">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-8 gap-y-10 px-5 py-12 sm:px-6 sm:py-14 lg:grid-cols-[1.35fr_1fr_1fr_1.2fr] lg:gap-12">
        <div className="col-span-2 lg:col-span-1">
          <Link
            href={`/${locale}`}
            className="inline-block font-display text-2xl font-semibold tracking-tight text-white transition-colors hover:text-turquoise"
          >
            {t(locale, "siteName")}
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-6 text-white/65">
            {isRu
              ? "Организуем туры и экскурсии по Узбекистану. Помогаем открыть страну с местными гидами и продуманными маршрутами."
              : "We organize tours and excursions across Uzbekistan, helping you discover the country with local guides and carefully planned routes."}
          </p>
        </div>

        <nav aria-label={isRu ? "Туры и услуги" : "Tours and services"}>
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-white">
            {isRu ? "Путешествия" : "Explore"}
          </h2>
          <ul className="space-y-3 text-sm">
            {exploreLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition-colors hover:text-turquoise">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label={isRu ? "Информация о компании" : "Company information"}>
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-white">
            {isRu ? "О компании" : "Company"}
          </h2>
          <ul className="space-y-3 text-sm">
            {companyLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition-colors hover:text-turquoise">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-white">
            {isRu ? "Свяжитесь с нами" : "Get in touch"}
          </h2>
          <p className="mb-4 max-w-xs text-sm leading-6 text-white/65">
            {isRu
              ? "Поможем подобрать маршрут и ответим на ваши вопросы."
              : "We’ll help you choose a route and answer your questions."}
          </p>
          <ul className="space-y-3 text-sm">
            <li>
              <a href={`tel:${phone.replace(/\\s/g, "")}`} className="transition-colors hover:text-turquoise">
                {phone}
              </a>
            </li>
            <li>
              <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-turquoise">
                WhatsApp
              </a>
            </li>
            <li>
              <a href={`https://t.me/${telegramUsername}`} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-turquoise">
                Telegram
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-5 text-xs text-white/55 sm:px-6 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {t(locale, "siteName")}. {t(locale, "footerRights")}</p>
          <div className="flex items-center gap-3">
            <span>{isRu ? "Язык сайта" : "Website language"}</span>
            <LanguageSwitcher currentLocale={locale} />
          </div>
        </div>
      </div>
    </footer>
  );
}
