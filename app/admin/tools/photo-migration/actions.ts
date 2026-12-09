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

export type PhotoMigrationBackup = {
  entity: PhotoMigrationRecord["entity"];
  slug: string;
  oldPhotos: Photo[];
  newPhotos: Photo[];
  completedAt: string;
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

function validPhotoSet(value: unknown): value is Photo[] {
  return Array.isArray(value) && value.length > 0 && value.length <= 10 && value.every(isPhoto);
}

function isMigrationPathSet(photos: Photo[], entity: PhotoMigrationRecord["entity"], slug: string) {
  const prefix = "migration/" + entity + "/" + slug + "/";
  return photos.every((photo) =>
    ["thumb", "medium", "full"].every((key) =>
      (photo[key as keyof Photo] as string).startsWith(prefix)
    )
  );
}

async function updatePhotos(
  entity: PhotoMigrationRecord["entity"],
  slug: string,
  expectedPhotos: Photo[],
  nextPhotos: Photo[]
): Promise<{ error?: string }> {
  const supabase = await requireAdmin();
  const { data, error } = await supabase
    .from(entity)
    .update({ photos: nextPhotos })
    .eq("slug", slug)
    .filter("photos", "eq", JSON.stringify(expectedPhotos))
    .select("slug")
    .maybeSingle();

  if (error) return { error: "Не удалось обновить запись: " + error.message };
  if (!data) return { error: "Ссылки в записи уже изменились. Обновите инвентарь; автоматическая перезапись отменена." };

  if (entity === "tours") revalidateTourPaths(slug, false);
  if (entity === "excursions") revalidateExcursionPaths(slug, false);
  if (entity === "transfers") revalidateTransferPaths(slug, false);
  return {};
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
        if (!validPhotoSet(row.photos)) {
          skippedRecords += 1;
          continue;
        }
        const photos = row.photos;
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
  if (!slug || slug.length > 180 || !validPhotoSet(expectedPhotos) || !validPhotoSet(nextPhotos)) {
    return { error: "Некорректные данные миграции." };
  }
  if (expectedPhotos.length !== nextPhotos.length || !isMigrationPathSet(nextPhotos, entity, slug)) {
    return { error: "Новая структура фотографий не прошла проверку." };
  }

  return updatePhotos(entity, slug, expectedPhotos, nextPhotos);
}

/**
 * Restore a single record from an exported/local backup manifest.
 * The compare-and-swap condition ensures newer edits are never overwritten.
 */
export async function rollbackPhotoMigrationRecord(
  backup: PhotoMigrationBackup
): Promise<{ error?: string }> {
  if (!backup || !["tours", "excursions", "transfers"].includes(backup.entity) ||
      typeof backup.slug !== "string" || !backup.slug || backup.slug.length > 180 ||
      !validPhotoSet(backup.oldPhotos) || !validPhotoSet(backup.newPhotos) ||
      backup.oldPhotos.length !== backup.newPhotos.length ||
      !isMigrationPathSet(backup.newPhotos, backup.entity, backup.slug)) {
    return { error: "Файл резервной записи имеет неверный формат." };
  }

  return updatePhotos(backup.entity, backup.slug, backup.newPhotos, backup.oldPhotos);
}
