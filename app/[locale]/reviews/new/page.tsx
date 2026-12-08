import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { isLocale, locales, type Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { localizedAlternates } from "@/lib/seo";
import { getReviewTargets } from "@/lib/review-targets";
import { ReviewForm } from "@/components/ReviewForm";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const locale = params.locale as Locale;
  return {
    title: `${t(locale, "reviewsWriteTitle")} — ${t(locale, "siteName")}`,
    alternates: localizedAlternates("/reviews/new", locale),
    robots: { index: false, follow: true },
  };
}

export default async function NewReviewPage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const targets = await getReviewTargets();

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <nav aria-label="breadcrumb" className="mb-6 font-mono text-sm text-ink/70">
        <Link href={`/${locale}`} className="hover:text-turquoise">
          {t(locale, "navHome")}
        </Link>{" "}
        /{" "}
        <Link href={`/${locale}/reviews`} className="hover:text-turquoise">
          {t(locale, "reviewsTitle")}
        </Link>{" "}
        / {t(locale, "reviewsWriteTitle")}
      </nav>
      <h1 className="font-display text-3xl">{t(locale, "reviewsWriteTitle")}</h1>
      <p className="mb-8 mt-3 text-ink/80">{t(locale, "reviewsFormIntro")}</p>
      <Suspense fallback={null}>
        <ReviewForm locale={locale} targets={targets} />
      </Suspense>
    </div>
  );
}
