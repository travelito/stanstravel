import type { ImageVariantSpec } from "@/lib/photo-compress";
import { MAX_REVIEW_PHOTO_BYTES } from "@/lib/reviews";

/**
 * Shared image output profiles.
 * Keep these limits in one place so every upload surface uses the same
 * normalization pipeline while retaining the dimensions appropriate to
 * listing photos and review photos.
 */
export const LISTING_IMAGE_VARIANTS = [
  { key: "thumb", maxDimension: 320, maxBytes: 20_000, minDimension: 240 },
  { key: "medium", maxDimension: 768, maxBytes: 60_000, minDimension: 480 },
  { key: "full", maxDimension: 1280, maxBytes: 100_000, minDimension: 640 },
] as const satisfies readonly ImageVariantSpec[];

export const REVIEW_IMAGE_VARIANTS = [
  { key: "full", maxDimension: 1600, maxBytes: MAX_REVIEW_PHOTO_BYTES, minDimension: 640 },
  { key: "thumb", maxDimension: 400, maxBytes: 40_000, minDimension: 240 },
] as const satisfies readonly ImageVariantSpec[];
