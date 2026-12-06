// Shared (browser + server) pieces of the reviews feature: types, limits and
// storage URLs. Review photos live in their own public bucket, `review-photos`
// (webp only, 100 KB per file), separate from the catalogue's `listing-photos`.

export const REVIEW_BUCKET = "review-photos";
export const MAX_REVIEW_PHOTOS = 5;
export const MAX_REVIEW_PHOTO_BYTES = 100 * 1024;

export type ReviewListingType = "tour" | "excursion" | "transfer" | "train_ticket";
export type ReviewStatus = "pending" | "approved" | "rejected";

// Paths relative to the bucket (same idea as `Photo` in lib/storage.ts).
export type ReviewPhoto = { thumb: string; full: string };

export function reviewPhotoUrl(path: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${REVIEW_BUCKET}/${path}`;
}

export function listingTypeToSection(type: ReviewListingType): string {
  return type === "train_ticket" ? "train-tickets" : `${type}s`;
}

export function sectionToListingType(section: string): ReviewListingType | null {
  switch (section) {
    case "tours":
      return "tour";
    case "excursions":
      return "excursion";
    case "transfers":
      return "transfer";
    case "train-tickets":
      return "train_ticket";
    default:
      return null;
  }
}

export function isListingType(value: string): value is ReviewListingType {
  return ["tour", "excursion", "transfer", "train_ticket"].includes(value);
}

// Public columns only — contact, admin_note and consent are private and the
// database refuses `select *` for visitors.
export const PUBLIC_REVIEW_COLUMNS =
  "id,created_at,published_at,listing_type,listing_slug,author_name,author_country,trip_month,rating,body,locale,photos,owner_reply,owner_reply_at,source";

export type PublicReview = {
  id: string;
  createdAt: string;
  publishedAt: string | null;
  listingType: ReviewListingType | null;
  listingSlug: string | null;
  authorName: string;
  authorCountry: string | null;
  tripMonth: string | null;
  rating: number;
  body: string;
  locale: "ru" | "en";
  photos: { thumb: string; full: string }[]; // full public URLs
  ownerReply: string | null;
};

type PublicReviewRow = {
  id: string;
  created_at: string;
  published_at: string | null;
  listing_type: ReviewListingType | null;
  listing_slug: string | null;
  author_name: string;
  author_country: string | null;
  trip_month: string | null;
  rating: number;
  body: string;
  locale: "ru" | "en";
  photos: ReviewPhoto[] | null;
  owner_reply: string | null;
};

export function rowToPublicReview(row: PublicReviewRow): PublicReview {
  return {
    id: row.id,
    createdAt: row.created_at,
    publishedAt: row.published_at,
    listingType: row.listing_type,
    listingSlug: row.listing_slug,
    authorName: row.author_name,
    authorCountry: row.author_country,
    tripMonth: row.trip_month,
    rating: row.rating,
    body: row.body,
    locale: row.locale,
    photos: (row.photos ?? []).map((p) => ({ thumb: reviewPhotoUrl(p.thumb), full: reviewPhotoUrl(p.full) })),
    ownerReply: row.owner_reply,
  };
}
