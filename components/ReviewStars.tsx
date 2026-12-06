import { Star } from "lucide-react";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";

export function ReviewStars({ rating, locale, size = 16 }: { rating: number; locale: Locale; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${rating} ${t(locale, "reviewOutOf5")}`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          width={size}
          height={size}
          aria-hidden="true"
          className={n <= rating ? "fill-clay text-clay" : "text-ink/25"}
        />
      ))}
    </span>
  );
}
