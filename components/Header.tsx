import Link from "next/link";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ShareButton } from "@/components/ShareButton";
import { MobileNav } from "@/components/MobileNav";

export function Header({ locale }: { locale: Locale }) {
  const navLinks = [
    { href: `/${locale}/tours`, label: t(locale, "navTours") },
    { href: `/${locale}/excursions`, label: t(locale, "navExcursions") },
    { href: `/${locale}/transfers`, label: t(locale, "navTransfers") },
    { href: `/${locale}/train-tickets`, label: t(locale, "navTrainTickets") },
    { href: `/${locale}/about`, label: t(locale, "navAbout") },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-ink/10 bg-plaster/95 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 py-2 flex items-center justify-between sm:px-6 sm:py-5 lg:py-5">
        <Link
          href={`/${locale}`}
          className="-m-2 rounded-sm p-2 font-display text-xl font-semibold tracking-tight transition-colors hover:text-turquoise"
        >
          {t(locale, "siteName")}
        </Link>
        <nav className="hidden lg:flex items-center gap-6 font-body text-sm">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-turquoise">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <ShareButton label={t(locale, "share")} locale={locale} />
          <LanguageSwitcher currentLocale={locale} />
          <MobileNav links={navLinks} menuLabel={t(locale, "navMenu")} openLabel={t(locale, "navOpenMenu")} closeLabel={t(locale, "navCloseMenu")} />
        </div>
      </div>

      <nav
        aria-label={t(locale, "navMenu")}
        className="mx-auto flex min-h-11 w-full max-w-7xl items-center justify-between gap-1 border-t border-ink/10 px-2 py-1 lg:hidden"
      >
        {navLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex min-w-0 flex-1 items-center justify-center rounded-md border border-ink/15 bg-white/65 px-0.5 py-2 text-center font-body text-[11px] font-semibold leading-tight text-ink transition-all duration-150 hover:border-turquoise hover:bg-white hover:text-turquoise active:scale-[0.97] active:bg-turquoise/10 focus-visible:relative focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-turquoise sm:text-xs"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
