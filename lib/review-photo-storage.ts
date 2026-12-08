import type { SupabaseClient } from "@supabase/supabase-js";
import { REVIEW_BUCKET, type ReviewPhoto } from "@/lib/reviews";

type ReviewPhotoBlobs = { full: Blob; thumb: Blob };

/**
 * Upload both WebP variants for each review photo.
 * If any upload fails, remove every object created by this attempt.
 */
export async function uploadReviewPhotoFiles(
  supabase: SupabaseClient,
  reviewId: string,
  photos: readonly ReviewPhotoBlobs[]
): Promise<ReviewPhoto[]> {
  const uploadedPaths: string[] = [];
  const uploadedPhotos: ReviewPhoto[] = [];
  const batchId = `${Date.now()}-${crypto.randomUUID()}`;

  try {
    for (const [index, photo] of photos.entries()) {
      const base = `reviews/${reviewId}/${batchId}-${index}`;
      const paths = {
        full: `${base}-full.webp`,
        thumb: `${base}-thumb.webp`,
      };

      for (const kind of ["full", "thumb"] as const) {
        const { error } = await supabase.storage
          .from(REVIEW_BUCKET)
          .upload(paths[kind], photo[kind], {
            contentType: "image/webp",
            cacheControl: "31536000",
          });

        if (error) throw new Error(error.message);
        uploadedPaths.push(paths[kind]);
      }

      uploadedPhotos.push(paths);
    }

    return uploadedPhotos;
  } catch (error) {
    if (uploadedPaths.length) {
      // Preserve the original upload error even if Storage cleanup also fails.
      await supabase.storage.from(REVIEW_BUCKET).remove(uploadedPaths).catch(() => undefined);
    }
    throw error;
  }
}

/** Remove uploaded review-photo objects when the database write fails. */
export async function removeReviewPhotoFiles(
  supabase: SupabaseClient,
  photos: readonly ReviewPhoto[]
): Promise<void> {
  const paths = photos.flatMap((photo) => [photo.full, photo.thumb]);
  if (!paths.length) return;

  const { error } = await supabase.storage.from(REVIEW_BUCKET).remove(paths);
  if (error) throw new Error(error.message);
}
