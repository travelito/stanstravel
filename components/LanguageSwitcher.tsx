"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, type Locale } from "@/lib/locales";

export function LanguageSwitcher({ currentLocale }: { currentLocale: Locale }) {
  const pathname = usePathname();
  // Strip the leading /<locale> segment so we can rebuild the path for the other locale.
  const path = pathname.replace(/^\/[a-z]{2}/, "");
  return (
    <div className="flex items-center gap-1" aria-label="Language switcher">
      {locales.map((locale) => (
        <Link
          key={locale}
          href={`/${locale}${path}`}
          aria-current={locale === currentLocale ? "true" : undefined}
          className={`inline-flex h-9 min-w-[36px] items-center justify-center rounded-md border px-2 font-mono text-xs font-semibold transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-turquoise sm:h-10 sm:min-w-[40px] ${
            locale === currentLocale
              ? "border-turquoise bg-turquoise text-white shadow-sm"
              : "border-ink/15 bg-white/70 text-ink/75 hover:border-turquoise hover:bg-white hover:text-turquoise active:bg-turquoise/10"
          }`}
        >
          {locale.toUpperCase()}
        </Link>
      ))}
    </div>
  );
}
