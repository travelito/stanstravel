import Link from "next/link";
import type { Photo } from "@/lib/storage";
import { CardPhotoSwiper } from "@/components/CardPhotoSwiper";
import { ShareButton } from "@/components/ShareButton";
import type { Locale } from "@/lib/locales";

export function ListingCard({
  href,
  photos,
  imageAlt,
  eyebrow,
  title,
  duration,
  fromLabel,
  price,
  priceUnit,
  priority,
  shareLabel,
  locale,
}: {
  href: string;
  photos: Photo[];
  imageAlt: string;
  eyebrow: string;
  title: string;
  duration: string;
  fromLabel: string;
  price: number;
  priceUnit: string;
  priority?: boolean;
  shareLabel: string;
  locale: Locale;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-turquoise/60 hover:shadow-md">
      <div className="relative h-52 w-full sm:h-56">
        <CardPhotoSwiper
          href={href}
          photos={photos}
          alt={imageAlt}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          priority={priority}
        />
        <div className="absolute right-3 top-3 z-20">
          <ShareButton label={shareLabel} locale={locale} url={href} title={title} />
        </div>
      </div>
      <Link href={href} className="flex flex-1 flex-col p-5">
        <p className="font-mono text-xs font-semibold uppercase tracking-wide text-turquoiseDark">{eyebrow}</p>
        <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-ink group-hover:text-indigo group-hover:underline">
          {title}
        </h3>
        <p className="mt-2 font-mono text-sm font-medium text-ink/70">{duration}</p>
        <p className="mt-auto pt-3 font-mono text-sm font-semibold text-ink/70">
          {fromLabel} <span className="text-base text-indigo">${price}</span>
          <span className="text-xs font-medium text-ink/70"> / {priceUnit}</span>
        </p>
      </Link>
    </div>
  );
}
