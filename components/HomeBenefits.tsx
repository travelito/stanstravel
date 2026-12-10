import { Banknote, Handshake, MapPin, ShieldCheck, Wallet } from "lucide-react";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";

const benefits = [
  { icon: Handshake, title: "benefitDirectTitle", body: "benefitDirectBody" },
  { icon: Wallet, title: "benefitNoPrepayTitle", body: "benefitNoPrepayBody" },
  { icon: ShieldCheck, title: "benefitNoFeesTitle", body: "benefitNoFeesBody" },
  { icon: Banknote, title: "benefitCurrencyTitle", body: "benefitCurrencyBody" },
  { icon: MapPin, title: "benefitLocalGuidesTitle", body: "benefitLocalGuidesBody" },
] as const;

export function HomeBenefits({ locale }: { locale: Locale }) {
  return (
    <section aria-labelledby="home-benefits-title" className="pb-7 pt-1 sm:pb-9">
      <h2 id="home-benefits-title" className="mb-3 text-center font-display text-xl sm:mb-5 sm:text-2xl">
        {t(locale, "homeBenefitsTitle")}
      </h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
        {benefits.map(({ icon: Icon, title, body }, index) => (
          <li
            key={title}
            className={`flex min-w-0 items-start gap-2 rounded-lg border border-ink/10 bg-white/60 px-2.5 py-3 sm:flex-col sm:items-center sm:gap-2 sm:px-3 sm:py-4 sm:text-center ${index === 4 ? "col-span-2 sm:col-span-1" : ""}`}
          >
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo/10 text-indigo sm:mt-0 sm:h-9 sm:w-9">
              <Icon aria-hidden="true" size={18} strokeWidth={1.8} />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-sm leading-snug text-ink sm:text-base">
                {t(locale, title)}
              </span>
              <span className="mt-1 block font-body text-xs leading-snug text-ink/65 sm:text-sm">
                {t(locale, body)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
