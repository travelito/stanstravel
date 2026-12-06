// Which tour / excursion / transfer / ticket a review is about, as a short
// label with a link. Pure functions (no database calls), so the card can be
// used on the server and in the browser.
import type { Locale } from "@/lib/locales";
import { listingTypeToSection, type PublicReview, type ReviewListingType } from "@/lib/reviews";
import type { ReviewTarget } from "@/lib/review-targets";

export type ReviewListingLabel = { type: ReviewListingType; title: string; href: string };

export function reviewListingLabel(
  review: Pick<PublicReview, "listingType" | "listingSlug">,
  targets: ReviewTarget[],
  locale: Locale
): ReviewListingLabel | null {
  if (!review.listingType || !review.listingSlug) return null;
  const target = targets.find((x) => x.type === review.listingType && x.slug === review.listingSlug);
  if (!target) return null; // the listing was removed: show no label
  return {
    type: target.type,
    title: target.title[locale],
    href: `/${locale}/${listingTypeToSection(target.type)}/${target.slug}`,
  };
}
