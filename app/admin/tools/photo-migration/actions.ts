"use server";

import { createClient } from "@/lib/auth/supabase-server";
import { isAdminUserId } from "@/lib/admin";
import { revalidateExcursionPaths } from "@/lib/revalidate";
import { revalidateTourPaths } from "@/lib/revalidate";
import { revalidateTransferPaths } from "@/lib/revalidate";
import type { Photo } from "@/lib/storage";

export type PhotoMigrationRecord = {
  entity: "tours" | "excursions" | "transfers";
  slug: string;
  photos: Photo[];
};

async function requireAdmin() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims as { sub?: string } | undefined;
  if (!isAdminUserId(claims?.sub)) throw new Error("Недостаточно прав.");
  return supabase;
}

function isPhotoMigrationEnabled() {
  return process.env.PHOTO_MIGRATION_ENABLED === "true" && process.env.VERCEL_ENV === "production";
}

function isPhoto(value: unknown): value is Photo {
  if (!value || typeof value !== "object") return false;
  const photo = value as Record<string, unknown>;
  return ["thumb", "medium", "full"].every(
    (key) => typeof photo[key] === "string" && (photo[key] as string).length > 0
  );
}

export async function getPhotoMigrationInventory(): Promise<{
  enabled: boolean;
  records: PhotoMigrationRecord[];
  skippedRecords: number;
  legacyImageRows: number;
  alreadyMigratedRecords: number;
}> {
  const supabase = await requireAdmin();
  const records: PhotoMigrationRecord[] = [];
  let skippedRecords = 0;
  let legacyImageRows = 0;
  let alreadyMigratedRecords = 0;

  for (const entity of ["tours", "excursions", "transfers"] as const) {
    let rows: unknown[] = [];
    let errorMessage: string | null = null;

    if (entity === "tours") {
      const result = await supabase.from("tours").select("slug,photos,image");
      rows = (result.data ?? []) as unknown as unknown[];
      errorMessage = result.error?.message ?? null;
    } else if (entity === "excursions") {
      const result = await supabase.from("excursions").select("slug,photos,image");
      rows = (result.data ?? []) as unknown as unknown[];
      errorMessage = result.error?.message ?? null;
    } else {
      const result = await supabase.from("transfers").select("slug,photos");
      rows = (result.data ?? []) as unknown as unknown[];
      errorMessage = result.error?.message ?? null;
    }

    if (errorMessage) throw new Error("Не удалось прочитать " + entity + ": " + errorMessage);

    for (const rawRow of rows) {
      if (!rawRow || typeof rawRow !== "object") {
        skippedRecords += 1;
        continue;
      }
      const row = rawRow as { slug: string; photos: unknown; image?: string | null };
      if (Array.isArray(row.photos) && row.photos.length > 0) {
        if (row.photos.some((photo: unknown) => !isPhoto(photo))) {
          skippedRecords += 1;
          continue;
        }
        const photos = row.photos as Photo[];
        if (photos.every((photo) => photo.full.startsWith("migration/" + entity + "/" + row.slug + "/"))) {
          alreadyMigratedRecords += 1;
          continue;
        }
        records.push({ entity, slug: row.slug, photos });
      } else if (row.image) {
        legacyImageRows += 1;
      }
    }
  }

  return {
    enabled: isPhotoMigrationEnabled(),
    records,
    skippedRecords,
    legacyImageRows,
    alreadyMigratedRecords,
  };
}

export async function replacePhotoMigrationRecord(
  entity: PhotoMigrationRecord["entity"],
  slug: string,
  expectedPhotos: Photo[],
  nextPhotos: Photo[]
): Promise<{ error?: string }> {
  if (!isPhotoMigrationEnabled()) {
    return { error: "Пакетная миграция отключена. Сейчас доступен только безопасный просмотр." };
  }
  if (!slug || slug.length > 180 || !Array.isArray(expectedPhotos) || !Array.isArray(nextPhotos)) {
    return { error: "Некорректные данные миграции." };
  }
  if (expectedPhotos.some((photo) => !isPhoto(photo)) || expectedPhotos.length !== nextPhotos.length || nextPhotos.some((photo) => !isPhoto(photo))) {
    return { error: "Новая структура фотографий не прошла проверку." };
  }
  if (nextPhotos.some((photo) => !["thumb", "medium", "full"].every((key) =>
    (photo[key as keyof Photo] as string).startsWith("migration/" + entity + "/" + slug + "/")
  ))) {
    return { error: "Путь новой фотографии не прошёл проверку." };
  }

  const supabase = await requireAdmin();
  const { data, error } = await supabase
    .from(entity)
    .update({ photos: nextPhotos })
    .eq("slug", slug)
    .filter("photos", "eq", JSON.stringify(expectedPhotos))
    .select("slug")
    .maybeSingle();

  if (error) return { error: "Не удалось обновить запись: " + error.message };
  if (!data) return { error: "Запись изменилась после проверки. Обновите список и повторите." };

  if (entity === "tours") revalidateTourPaths(slug, false);
  if (entity === "excursions") revalidateExcursionPaths(slug, false);
  if (entity === "transfers") revalidateTransferPaths(slug, false);
  return {};
}
