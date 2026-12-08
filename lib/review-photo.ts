// Review photos use the same browser-side normalization pipeline as listing photos.
// Full review images are capped at 100 KB; thumbnails at 40 KB.
import { ImageProcessingError, processImageVariants } from "@/lib/photo-compress";
import { REVIEW_IMAGE_VARIANTS } from "@/lib/image-variants";

export class ReviewPhotoError extends Error {
  constructor(public code: "read" | "heic" | "webp" | "size") {
    super(code);
  }
}

export async function processReviewPhoto(file: File): Promise<{ full: Blob; thumb: Blob }> {
  try {
    const variants = await processImageVariants(file, REVIEW_IMAGE_VARIANTS);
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
