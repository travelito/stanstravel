import type { SupabaseClient } from "@supabase/supabase-js";

export type Photo = { thumb: string; medium: string; full: string };

const BUCKET = "listing-photos";

export const MAX_PHOTO_SIZE = 20 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/bmp", "image/tiff", "image/heic", "image/heif"];

export function photoPublicUrl(path: string): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL + "/storage/v1/object/public/" + BUCKET + "/" + path;
}

export function resolvePhotos(photoPaths: Photo[] | null | undefined, legacyImage: string | null): Photo[] {
  if (photoPaths && photoPaths.length > 0) {
    return photoPaths.map((photo) => ({
      thumb: photoPublicUrl(photo.thumb),
      medium: photoPublicUrl(photo.medium),
      full: photoPublicUrl(photo.full),
    }));
  }
  if (legacyImage) return [{ thumb: legacyImage, medium: legacyImage, full: legacyImage }];
  return [];
}

export async function uploadListingPhoto(
  supabase: SupabaseClient,
  path: string,
  blob: Blob
): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: "image/webp",
    cacheControl: "31536000",
  });
  if (error) throw new Error("Не удалось загрузить фото: " + error.message);
}

export async function removeListingPhotoFiles(supabase: SupabaseClient, paths: string[]): Promise<void> {
  await supabase.storage.from(BUCKET).remove(paths);
}
