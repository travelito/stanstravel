import { revalidatePath } from "next/cache";
import { locales } from "@/lib/locales";
import { CITY_LABELS } from "@/lib/cities";
import { cityPagePath } from "@/lib/city-pages";
import { notifyIndexNow } from "@/lib/indexnow";
import { listingTypeToSection, type ReviewListingType } from "@/lib/reviews";

// Public pages of one section (the list and, if given, the changed page),
// in every language. Sent to IndexNow so Bing and Yandex hear about changes.
function sectionUrls(section: string, slug?: string): string[] {
  return locales.flatMap((locale) => [
    `/${locale}/${section}`,
    ...(slug ? [`/${locale}/${section}/${slug}`] : []),
  ]);
}

// `notify` is false for photo-only edits, so that uploading several photos
// does not send a ping for every one of them.
export async function revalidateTourPaths(slug?: string, notify = true) {
  revalidatePath("/");
  for (const locale of locales) {
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/tours`);
    if (slug) revalidatePath(`/${locale}/tours/${slug}`);
  }
  revalidatePath("/sitemap.xml");

  // Admin list/edit pages aren't statically generated, but Next.js still
  // prefetches and client-caches their rendered output — without this, the
  // edit form can keep showing pre-save data after a Link navigation back
  // into it, even though the DB write already succeeded.
  revalidatePath("/admin/tours");
  if (slug) revalidatePath(`/admin/tours/${slug}`);

  if (notify) await notifyIndexNow(sectionUrls("tours", slug));
}

export async function revalidateExcursionPaths(slug?: string, notify = true) {
  revalidatePath("/");
  for (const locale of locales) {
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/excursions`);
    if (slug) revalidatePath(`/${locale}/excursions/${slug}`);
  }
  revalidatePath("/[locale]/excursions/city/[city]", "page");
  revalidatePath("/sitemap.xml");

  revalidatePath("/admin/excursions");
  if (slug) revalidatePath(`/admin/excursions/${slug}`);

  // City pages list the same excursions. The saved excursion's city is not
  // known here (and it may have just moved), so all city pages are sent.
  const cityUrls = locales.flatMap((locale) =>
    Object.keys(CITY_LABELS).map((city) => `/${locale}${cityPagePath(city)}`)
  );
  if (notify) await notifyIndexNow([...sectionUrls("excursions", slug), ...cityUrls]);
}

export async function revalidateTransferPaths(slug?: string, notify = true) {
  revalidatePath("/");
  for (const locale of locales) {
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/transfers`);
    if (slug) revalidatePath(`/${locale}/transfers/${slug}`);
  }
  revalidatePath("/sitemap.xml");

  revalidatePath("/admin/transfers");
  if (slug) revalidatePath(`/admin/transfers/${slug}`);

  if (notify) await notifyIndexNow(sectionUrls("transfers", slug));
}

export async function revalidateTrainTicketPaths(slug?: string, notify = true) {
  revalidatePath("/");
  for (const locale of locales) {
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/train-tickets`);
    if (slug) revalidatePath(`/${locale}/train-tickets/${slug}`);
  }
  revalidatePath("/sitemap.xml");

  revalidatePath("/admin/train-tickets");
  if (slug) revalidatePath(`/admin/train-tickets/${slug}`);

  if (notify) await notifyIndexNow(sectionUrls("train-tickets", slug));
}

// Reviews: refresh the listing section as well as the review's own page,
// because section cards display aggregate rating and review count.
export async function revalidateReviewPaths(
  listing?: { type: ReviewListingType | null; slug: string | null },
  reviewId?: string,
  notify = false
) {
  const urls: string[] = [];
  for (const locale of locales) {
    // The home page shows the newest reviews, so it is refreshed too.
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/reviews`);
    urls.push(`/${locale}`, `/${locale}/reviews`);
    if (listing?.type) {
      const section = listingTypeToSection(listing.type);
      // The listing page aggregates approved reviews into each card's rating.
      revalidatePath(`/${locale}/${section}`);
      urls.push(`/${locale}/${section}`);
      if (listing.slug) {
        revalidatePath(`/${locale}/${section}/${listing.slug}`);
        urls.push(`/${locale}/${section}/${listing.slug}`);
      }
    }
  }
  // City pages show the same cards with ratings as the excursions list.
  if (listing?.type === "excursion") revalidatePath("/[locale]/excursions/city/[city]", "page");
  revalidatePath("/admin");
  revalidatePath("/admin/reviews");
  if (reviewId) revalidatePath(`/admin/reviews/${reviewId}`);

  if (notify) await notifyIndexNow(urls);
}
