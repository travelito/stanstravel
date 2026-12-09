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
  id: string;
  entity: PhotoMigrationRecord["entity"];
  slug: string;
  oldPhotos: Photo[];
  newPhotos: Photo[];
  status: "pending" | "completed" | "rolled_back";
  createdAt: string;
  completedAt: string | null;
  rolledBackAt: string | null;
};

function mapBackup(row: Record<string, unknown>): PhotoMigrationBackup {
  return {
    id: String(row.id),
    entity: row.entity as PhotoMigrationRecord["entity"],
    slug: String(row.slug),
    oldPhotos: row.old_photos as Photo[],
    newPhotos: row.new_photos as Photo[],
    status: row.status as PhotoMigrationBackup["status"],
    createdAt: String(row.created_at),
    completedAt: typeof row.completed_at === "string" ? row.completed_at : null,
    rolledBackAt: typeof row.rolled_back_at === "string" ? row.rolled_back_at : null,
  };
}

export async function listPhotoMigrationBackups(): Promise<{ backups: PhotoMigrationBackup[]; error?: string }> {
  const supabase = await requireAdmin();
  const { data, error } = await supabase
    .from("photo_migration_backups")
    .select("*")
    .in("status", ["pending", "completed"])
    .order("created_at", { ascending: true });
  if (error) return { backups: [], error: "Не удалось загрузить резервные данные: " + error.message };
  return { backups: (data ?? []).map((row) => mapBackup(row as Record<string, unknown>)) };
}

export async function createPhotoMigrationBackup(
  entity: PhotoMigrationRecord["entity"],
  slug: string,
  oldPhotos: Photo[],
  newPhotos: Photo[]
): Promise<{ backup?: PhotoMigrationBackup; error?: string }> {
  if (!isPhotoMigrationEnabled()) return { error: "Миграция отключена." };
  if (!slug || slug.length > 180 || !validPhotoSet(oldPhotos) || !validPhotoSet(newPhotos) ||
      oldPhotos.length !== newPhotos.length || !isMigrationPathSet(newPhotos, entity, slug)) {
    return { error: "Некорректные данные резервной копии." };
  }
  const supabase = await requireAdmin();
  const { data, error } = await supabase.from("photo_migration_backups").insert({
    entity,
    slug,
    old_photos: oldPhotos,
    new_photos: newPhotos,
    status: "pending",
  }).select("*").single();
  if (error || !data) return { error: "Не удалось сохранить резервную копию в Supabase: " + (error?.message ?? "нет данных") };
  return { backup: mapBackup(data as Record<string, unknown>) };
}

export async function completePhotoMigrationBackup(id: string): Promise<{ error?: string }> {
  const supabase = await requireAdmin();
  const { data, error } = await supabase.from("photo_migration_backups")
    .update({ status: "completed", completed_at: new Date().toISOString() })
    .eq("id", id).eq("status", "pending").select("id").maybeSingle();
  if (error || !data) return { error: "Не удалось подтвердить резервную запись в Supabase: " + (error?.message ?? "запись не найдена") };
  return {};
}

export async function deletePendingPhotoMigrationBackup(id: string): Promise<{ error?: string }> {
  const supabase = await requireAdmin();
  const { error } = await supabase.from("photo_migration_backups")
    .delete().eq("id", id).eq("status", "pending");
  return error ? { error: "Не удалось удалить временную резервную запись: " + error.message } : {};
}

export async function markPhotoMigrationBackupRolledBack(id: string): Promise<{ error?: string }> {
  const supabase = await requireAdmin();
  const { data, error } = await supabase.from("photo_migration_backups")
    .update({ status: "rolled_back", rolled_back_at: new Date().toISOString() })
    .eq("id", id).eq("status", "completed").select("id").maybeSingle();
  if (error || !data) return { error: "Не удалось отметить откат в журнале: " + (error?.message ?? "запись не найдена") };
  return {};
}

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
 * Restore a single record from its server-side backup mapping.
 */
export async function rollbackPhotoMigrationRecord(
  backupId: string
): Promise<{ error?: string; newPhotos?: Photo[] }> {
  if (typeof backupId !== "string" || !/^[0-9a-f-]{36}$/i.test(backupId)) {
    return { error: "Некорректный идентификатор резервной записи." };
  }

  const supabase = await requireAdmin();
  const { data, error } = await supabase
    .from("photo_migration_backups")
    .select("*")
    .eq("id", backupId)
    .eq("status", "completed")
    .maybeSingle();
  if (error || !data) {
    return { error: "Завершённая резервная запись не найдена. Откат отменён." };
  }

  const backup = mapBackup(data as Record<string, unknown>);
  if (!["tours", "excursions", "transfers"].includes(backup.entity) ||
      !backup.slug || backup.slug.length > 180 ||
      !validPhotoSet(backup.oldPhotos) || !validPhotoSet(backup.newPhotos) ||
      backup.oldPhotos.length !== backup.newPhotos.length ||
      !isMigrationPathSet(backup.newPhotos, backup.entity, backup.slug)) {
    return { error: "Сохранённая резервная запись имеет неверный формат." };
  }

  const result = await updatePhotos(backup.entity, backup.slug, backup.newPhotos, backup.oldPhotos);
  if (result.error) return result;
  const marked = await markPhotoMigrationBackupRolledBack(backup.id);
  if (marked.error) return { error: marked.error };
  return { newPhotos: backup.newPhotos };
}


export type PhotoMigrationStats = {
  totalRecords: number;
  optimizedRecords: number;
  remainingRecords: number;
  totalPhotos: number;
  optimizedPhotos: number;
  remainingPhotos: number;
  completedBackupRecords: number;
  recordsWithoutBackup: number;
  legacyImageRows: number;
  invalidPhotoRecords: number;
};

/**
 * Full inventory for the admin dashboard. Unlike the migration queue, this
 * includes both already-migrated and not-yet-migrated records.
 */
export async function getPhotoMigrationStats(): Promise<PhotoMigrationStats> {
  const supabase = await requireAdmin();
  let totalRecords = 0;
  let optimizedRecords = 0;
  let remainingRecords = 0;
  let totalPhotos = 0;
  let optimizedPhotos = 0;
  let remainingPhotos = 0;
  let legacyImageRows = 0;
  let invalidPhotoRecords = 0;
  const optimizedKeys = new Set<string>();

  for (const entity of ["tours", "excursions", "transfers"] as const) {
    const result = entity === "transfers"
      ? await supabase.from(entity).select("slug,photos")
      : await supabase.from(entity).select("slug,photos,image");
    if (result.error) {
      throw new Error("Не удалось прочитать статистику " + entity + ": " + result.error.message);
    }

    for (const raw of result.data ?? []) {
      const row = raw as { slug: string; photos: unknown; image?: string | null };
      if (!Array.isArray(row.photos) || row.photos.length === 0) {
        if (row.image) legacyImageRows += 1;
        continue;
      }
      if (!validPhotoSet(row.photos)) {
        invalidPhotoRecords += 1;
        continue;
      }

      totalRecords += 1;
      totalPhotos += row.photos.length;
      const prefix = "migration/" + entity + "/" + row.slug + "/";
      const migratedCount = row.photos.filter((photo) =>
        photo.thumb.startsWith(prefix) &&
        photo.medium.startsWith(prefix) &&
        photo.full.startsWith(prefix)
      ).length;
      optimizedPhotos += migratedCount;
      remainingPhotos += row.photos.length - migratedCount;

      if (migratedCount === row.photos.length) {
        optimizedRecords += 1;
        optimizedKeys.add(entity + "/" + row.slug);
      } else remainingRecords += 1;
    }
  }

  const backupResult = await supabase
    .from("photo_migration_backups")
    .select("entity,slug")
    .eq("status", "completed");
  if (backupResult.error) {
    throw new Error("Не удалось проверить резервные соответствия: " + backupResult.error.message);
  }

  const backedUp = new Set((backupResult.data ?? []).map((row) => row.entity + "/" + row.slug));
  const recordsWithoutBackup = [...optimizedKeys].filter((key) => !backedUp.has(key)).length;

  return {
    totalRecords,
    optimizedRecords,
    remainingRecords,
    totalPhotos,
    optimizedPhotos,
    remainingPhotos,
    completedBackupRecords: backedUp.size,
    recordsWithoutBackup,
    legacyImageRows,
    invalidPhotoRecords,
  };
}
