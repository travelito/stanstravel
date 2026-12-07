// Review photos use the same browser-side normalization pipeline as listing photos.
// Full review images are capped at 100 KB; thumbnails at 40 KB.
import { ImageProcessingError, processImageVariants } from "@/lib/photo-compress";
import { MAX_REVIEW_PHOTO_BYTES } from "@/lib/reviews";

export class ReviewPhotoError extends Error {
  constructor(public code: "read" | "heic" | "webp" | "size") {
    super(code);
  }
}

export async function processReviewPhoto(file: File): Promise<{ full: Blob; thumb: Blob }> {
  try {
    const variants = await processImageVariants(file, [
      { key: "full", maxDimension: 1600, maxBytes: Math.min(100_000, MAX_REVIEW_PHOTO_BYTES), minDimension: 640 },
      { key: "thumb", maxDimension: 400, maxBytes: 40_000, minDimension: 240 },
    ]);
    return { full: variants.full, thumb: variants.thumb };
  } catch (error) {
    if (error instanceof ImageProcessingError) {
      if (error.code === "type") throw new ReviewPhotoError("read");
      if (error.code === "size") throw new ReviewPhotoError("size");
      if (error.code === "decode") {
        const heic = /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
        throw new ReviewPhotoError(heic ? "heic" : "read");
      }
      if (error.code === "encode") throw new ReviewPhotoError("webp");
      throw new ReviewPhotoError("size");
    }
    throw new ReviewPhotoError("read");
  }
}
