// Reads approved reviews with the public (anon) client. Row-level security
// guarantees visitors only ever receive approved rows and public columns.
import { supabase } from "@/lib/supabase";
import {
  PUBLIC_REVIEW_COLUMNS,
  rowToPublicReview,
  type PublicReview,
  type ReviewListingType,
} from "@/lib/reviews";

export { REVIEWS_PAGE_SIZE } from "@/lib/data/reviews-constants";

export type ReviewStats = { count: number; average: number | null };

type Scope = { listingType?: ReviewListingType; listingSlug?: string };

function scoped<T extends { eq: (c: string, v: string) => T }>(query: T, scope: Scope): T {
  let q = query;
  if (scope.listingType && scope.listingSlug) {
    q = q.eq("listing_type", scope.listingType).eq("listing_slug", scope.listingSlug);
  }
  return q;
}

export async function getApprovedReviews(
  scope: Scope,
  limit: number,
  offset = 0
): Promise<PublicReview[]> {
  const query = supabase
    .from("reviews")
    .select(PUBLIC_REVIEW_COLUMNS)
    .eq("status", "approved")
    .order("published_at", { ascending: false })
    .range(offset, offset + limit - 1);
  const { data, error } = await scoped(query, scope);
  if (error) {
    console.error("getApprovedReviews failed:", error.message);
    return [];
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[]).map(rowToPublicReview);
}

// Number of approved reviews and their average rating (null when none).
export async function getReviewStats(scope: Scope): Promise<ReviewStats> {
  const query = supabase.from("reviews").select("rating").eq("status", "approved").limit(5000);
  const { data, error } = await scoped(query, scope);
  if (error || !data || data.length === 0) {
    if (error) console.error("getReviewStats failed:", error.message);
    return { count: 0, average: null };
  }
  const sum = data.reduce((acc, r) => acc + (r.rating as number), 0);
  return { count: data.length, average: sum / data.length };
}
