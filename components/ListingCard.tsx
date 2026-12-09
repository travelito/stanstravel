import Link from "next/link";
import { Clock3 } from "lucide-react";
import type { Photo } from "@/lib/storage";
import { CardPhotoSwiper } from "@/components/CardPhotoSwiper";
import { ShareButton } from "@/components/ShareButton";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { whatsappNumber, telegramUsername } from "@/lib/contact";
import type { PriceTier, PricingModel } from "@/lib/pricing";

export function ListingCard({
  href, photos, imageAlt, eyebrow, title, duration, fromLabel, price, priceUnit,
  priority, shareLabel, locale, summary, pricingModel, priceTiers, tourType,
  included, rating, reviewCount, compactTitle = false, showInfoPanel = false,
  listingKind = "excursion",
}: {
  href: string; photos: Photo[]; imageAlt: string; eyebrow: string; title: string;
  duration: string; fromLabel: string; price: number; priceUnit: string;
  priority?: boolean; shareLabel: string; locale: Locale; summary?: string;
  pricingModel?: PricingModel; priceTiers?: PriceTier[] | null; tourType?: string | null;
  included?: string[]; rating?: number | null; reviewCount?: number;
  compactTitle?: boolean; showInfoPanel?: boolean; listingKind?: "tour" | "excursion";
}) {
  const isRu = locale === "ru";
  const hasTierTable = showInfoPanel && pricingModel === "group" && (priceTiers?.length ?? 0) > 0;
  const includedItems = (included ?? []).slice(0, 2);
  const message = `${t(locale, "quickContactMessage")} — ${title}`;
  const whatsappHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
  const telegramHref = `https://t.me/${telegramUsername}?text=${encodeURIComponent(message)}`;

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-turquoise/60 hover:shadow-md">
      <div className="relative h-52 w-full sm:h-56">
        <CardPhotoSwiper href={href} photos={photos} alt={imageAlt} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" priority={priority} />
        <div className="absolute right-3 top-3 z-20">
          <ShareButton label={shareLabel} locale={locale} url={href} title={title} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-wide text-turquoiseDark">{eyebrow}</p>
          <span className="inline-flex items-center gap-2 rounded-full bg-turquoise/10 px-3 py-2 text-sm font-semibold text-turquoiseDark">
            <Clock3 className="h-4 w-4" aria-hidden="true" />
            {duration}
          </span>
        </div>
        <Link href={href} className="block">
          <h3 className={"mt-2 font-display font-semibold leading-snug text-ink group-hover:text-indigo group-hover:underline " + (compactTitle ? "text-base" : "text-lg")}>{title}</h3>
        </Link>
        {summary && <p className="mt-2 hidden text-sm leading-relaxed text-ink/75 line-clamp-3 sm:block lg:hidden">{summary}</p>}

        {hasTierTable && (
          <div className="mt-4 overflow-hidden rounded-lg border border-ink/15">
            <div className="grid grid-cols-[1fr_auto] bg-plaster/70 px-3 py-2 font-mono text-xs font-semibold uppercase tracking-wide text-ink/70">
              <span>{isRu ? "Размер группы" : "Group size"}</span>
              <span>{isRu ? "Стоимость" : "Price"}</span>
            </div>
            {(priceTiers ?? []).map((tier, index) => (
              <div key={index} className="grid grid-cols-[1fr_auto] items-center border-t border-ink/10 px-3 py-2.5 text-sm">
                <span className="text-ink/80">{tier.from}–{tier.to} {isRu ? "чел." : "people"}</span>
                <span className="font-semibold text-ink">USD {tier.price} <span className="font-medium text-ink/65">/ {isRu ? "группа" : "group"}</span></span>
              </div>
            ))}
          </div>
        )}

        {showInfoPanel && includedItems.length > 0 && (
          <div className="mt-3 text-sm text-ink/70">
            <span className="font-semibold text-ink">{isRu ? "Включено:" : "Included:"}</span>{" "}
            {includedItems.join(", ")}
          </div>
        )}

        {showInfoPanel && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            {rating != null && (reviewCount ?? 0) > 0 ? (
              <div className="flex items-center gap-2 text-sm">
                <span className="tracking-tight text-amber-500" aria-label={isRu ? "Рейтинг" : "Rating"}>★★★★★</span>
                <span className="font-semibold text-ink">{rating.toFixed(1)}</span>
                <span className="text-ink/55">({reviewCount} {isRu ? "отзывов" : "reviews"})</span>
              </div>
            ) : <span className="text-xs text-ink/50">{isRu ? "Пока без отзывов" : "No reviews yet"}</span>}
            {tourType && (
              <span className="rounded-lg bg-turquoise/10 px-3 py-1.5 text-sm font-semibold text-turquoiseDark">
                {tourType === "group" ? (isRu ? "Групповая" : "Group") : (isRu ? "Индивидуальная" : "Private")}
              </span>
            )}
          </div>
        )}

        {showInfoPanel ? (
          <div className="mt-auto mt-4 border-t border-ink/10 pt-3">
            <p className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-ink/60">
              <span className={listingKind === "excursion" ? "hidden sm:inline" : ""}>{listingKind === "tour" ? (isRu ? "Стоимость тура" : "Tour price") : (isRu ? "Стоимость экскурсии" : "Excursion price")}</span>
              <span className="text-base font-semibold text-ink">{fromLabel} USD {price} <span className="text-sm font-semibold text-ink/75">/ {priceUnit}</span></span>
            </p>
            <Link href={href} className="mt-3 flex w-full items-center justify-center rounded-lg bg-turquoiseDark px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo">{t(locale, "viewDetails")}</Link>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-turquoiseDark/60 px-3 py-2 text-center text-sm font-semibold text-turquoiseDark hover:bg-turquoise/5">WhatsApp</a>
              <a href={telegramHref} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-sky-600/60 px-3 py-2 text-center text-sm font-semibold text-sky-700 hover:bg-sky-50">Telegram</a>
            </div>
          </div>
        ) : (
          <Link href={href} className="mt-auto block pt-3 font-mono text-sm font-semibold text-ink/70">
            {fromLabel} <span className="text-base text-indigo">${price}</span>
            <span className="text-sm font-medium text-ink/75"> / {priceUnit}</span>
          </Link>
        )}
      </div>
    </div>
  );
}
