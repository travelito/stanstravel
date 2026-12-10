import type { Metadata } from "next";
import Link from "next/link";
import { isLocale, locales, type Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { notFound } from "next/navigation";
import { FAQSection } from "@/components/FAQSection";
import { getFaqSection } from "@/lib/faqs";
import { localizedAlternates } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbNode, faqPageNode, graph, pageNode, pageUrl } from "@/lib/schema";
import { phone, whatsappNumber } from "@/lib/contact";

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
    title: `${t(locale, "aboutTitle")} — ${t(locale, "siteName")}`,
    description: t(locale, "aboutIntro"),
    alternates: localizedAlternates("/about", locale),
  };
}

export default function AboutPage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;

  const faq = getFaqSection(locale, "about");

  const jsonLd = graph(
    pageNode({
      locale,
      path: "/about",
      type: "AboutPage",
      name: t(locale, "aboutTitle"),
      description: t(locale, "aboutIntro"),
    }),
    breadcrumbNode([
      { name: t(locale, "navHome"), url: pageUrl(locale) },
      { name: t(locale, "aboutTitle"), url: pageUrl(locale, "/about") },
    ]),
    faqPageNode({ locale, path: "/about", items: faq.items }),
  );

  const reasons = [
    { title: t(locale, "aboutReason1Title"), body: t(locale, "aboutReason1Body"), icon: "guide" },
    { title: t(locale, "aboutReason2Title"), body: t(locale, "aboutReason2Body"), icon: "experience" },
    { title: t(locale, "aboutReason3Title"), body: t(locale, "aboutReason3Body"), icon: "personal" },
    { title: t(locale, "aboutReason4Title"), body: t(locale, "aboutReason4Body"), icon: "planning" },
    { title: t(locale, "aboutReason5Title"), body: t(locale, "aboutReason5Body"), icon: "care" },
  ];

  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <JsonLd data={jsonLd} />
      <nav aria-label="breadcrumb" className="text-sm text-ink/70 mb-6 font-mono">
        <Link href={`/${locale}`} className="hover:text-turquoise">
          {t(locale, "navHome")}
        </Link>{" "}
        / {t(locale, "aboutTitle")}
      </nav>

      <header className="mb-10 max-w-3xl">
        <p className="mb-3 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-turquoiseDark">
          StansTravel
        </p>
        <h1 className="font-display text-3xl leading-tight sm:text-4xl mb-4">
          {t(locale, "aboutTitle")}
        </h1>
        <p className="font-display text-xl leading-relaxed text-indigo mb-4">
          {t(locale, "aboutSlogan")}
        </p>
        <p className="text-ink/80 leading-relaxed">{t(locale, "aboutIntro")}</p>
      </header>

      <section aria-labelledby="about-reasons-title" className="mb-14">
        <h2 id="about-reasons-title" className="font-display text-2xl mb-6">
          {t(locale, "aboutReasonsTitle")}
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {reasons.map((r) => (
            <article key={r.icon} className="rounded-xl border border-ink/10 bg-white/50 p-5 sm:p-6">
              <div
                aria-hidden="true"
                className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-turquoise/10 text-turquoiseDark"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                >
                  {r.icon === "guide" && (
                    <>
                      <circle cx="12" cy="8" r="3" />
                      <path d="M5.5 20a6.5 6.5 0 0 1 13 0" />
                      <path d="M18 5.5 19 7l1.8.3-1.3 1.3.3 1.9-1.8-.9-1.7.9.3-1.9-1.3-1.3 1.8-.3z" />
                    </>
                  )}
                  {r.icon === "experience" && (
                    <>
                      <circle cx="12" cy="12" r="8.5" />
                      <path d="M12 7v5l3.5 2" />
                    </>
                  )}
                  {r.icon === "personal" && (
                    <>
                      <circle cx="12" cy="12" r="8.5" />
                      <path d="m8.5 12 2.2 2.2 4.8-5" />
                      <path d="M12 3.5v2M20.5 12h-2" />
                    </>
                  )}
                  {r.icon === "planning" && (
                    <>
                      <path d="M4 6.5h10M4 12h7M4 17.5h5" />
                      <circle cx="17" cy="15.5" r="3.5" />
                      <path d="m15.7 15.5 1 1 2-2.2" />
                    </>
                  )}
                  {r.icon === "care" && (
                    <path d="M20.8 8.8c0 4.2-8.8 10-8.8 10s-8.8-5.8-8.8-10A4.6 4.6 0 0 1 12 6.2a4.6 4.6 0 0 1 8.8 2.6Z" />
                  )}
                </svg>
              </div>
              <h3 className="mb-2 font-display text-lg leading-snug">{r.title}</h3>
              <p className="text-sm leading-relaxed text-ink/70">{r.body}</p>
            </article>
          ))}
        </div>
      </section>

      <FAQSection section={faq} />

      <div className="border-t border-ink/10 pt-8">
        <h2 className="font-display text-xl mb-4">{t(locale, "contactsTitle")}</h2>
        <p className="font-mono text-sm mb-2">
          {t(locale, "contactsPhone")}:{" "}
          <a href={`tel:${phone.replace(/\s/g, "")}`} className="text-indigo hover:text-turquoise">
            {phone}
          </a>
        </p>
        <a
          href={`https://wa.me/${whatsappNumber}`}
          className="inline-block mt-2 bg-indigo text-plaster px-5 py-2.5 rounded-md font-body text-sm hover:bg-turquoise transition-colors"
        >
          {t(locale, "contactsWhatsapp")}
        </a>
      </div>
    </div>
  );
}
