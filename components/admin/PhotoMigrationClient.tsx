"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/auth/supabase-browser";
import { ImageProcessingError, processImageVariants } from "@/lib/photo-compress";
import { photoPublicUrl, type Photo } from "@/lib/storage";
import {
  replacePhotoMigrationRecord,
  rollbackPhotoMigrationRecord,
  type PhotoMigrationBackup,
  type PhotoMigrationRecord,
} from "@/app/admin/tools/photo-migration/actions";

const SPECS = [
  { key: "thumb", maxDimension: 320, maxBytes: 20_000, minDimension: 240 },
  { key: "medium", maxDimension: 768, maxBytes: 60_000, minDimension: 480 },
  { key: "full", maxDimension: 1280, maxBytes: 100_000, minDimension: 640 },
] as const;
const BACKUP_KEY = "stanstravel-photo-migration-backups-v1";

function makeToken() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Date.now() + "-" + Math.random().toString(36).slice(2, 10);
}

function readBackups(): PhotoMigrationBackup[] {
  try {
    const raw = window.localStorage.getItem(BACKUP_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed as PhotoMigrationBackup[] : [];
  } catch {
    return [];
  }
}

function saveBackups(backups: PhotoMigrationBackup[]) {
  try {
    window.localStorage.setItem(BACKUP_KEY, JSON.stringify(backups));
    return true;
  } catch {
    return false;
  }
}

export function PhotoMigrationClient({
  records,
  enabled,
  skippedRecords,
  legacyImageRows,
  alreadyMigratedRecords,
}: {
  records: PhotoMigrationRecord[];
  enabled: boolean;
  skippedRecords: number;
  legacyImageRows: number;
  alreadyMigratedRecords: number;
}) {
  const [running, setRunning] = useState(false);
  const [rollingBack, setRollingBack] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [current, setCurrent] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const [backups, setBackups] = useState<PhotoMigrationBackup[]>([]);
  const [backupStorageWarning, setBackupStorageWarning] = useState(false);
  const BATCH_SIZE = 10;
  const batchRecords = records.slice(0, BATCH_SIZE);
  const [exportedBackupCount, setExportedBackupCount] = useState(0);

  useEffect(() => {
    setBackups(readBackups());
  }, []);

  function persistBackups(next: PhotoMigrationBackup[]) {
    setBackups(next);
    const saved = saveBackups(next);
    setBackupStorageWarning(!saved);
    return saved;
  }

  async function migrateRecord(record: PhotoMigrationRecord): Promise<boolean> {
    const supabase = createClient();
    const nextPhotos: Photo[] = [];
    const uploadedPaths: string[] = [];

    try {
      for (const photo of record.photos) {
        const response = await fetch(photoPublicUrl(photo.full), { cache: "no-store" });
        if (!response.ok) {
          throw new Error("Не удалось скачать исходник " + photo.full + " (HTTP " + response.status + ").");
        }

        const sourceBlob = await response.blob();
        if (!sourceBlob.type.startsWith("image/")) {
          throw new Error("Исходник не распознан как изображение: " + photo.full);
        }
        const sourceFile = new File([sourceBlob], "source-image", { type: sourceBlob.type });
        const variants = await processImageVariants(sourceFile, SPECS);
        const token = makeToken();
        const base = "migration/" + record.entity + "/" + record.slug + "/" + token;
        const paths: Photo = {
          thumb: base + "-thumb.webp",
          medium: base + "-medium.webp",
          full: base + "-full.webp",
        };

        for (const key of ["thumb", "medium", "full"] as const) {
          const { error } = await supabase.storage.from("listing-photos").upload(
            paths[key],
            variants[key],
            { contentType: "image/webp", cacheControl: "31536000", upsert: false }
          );
          if (error) throw new Error("Ошибка загрузки варианта " + key + ": " + error.message);
          uploadedPaths.push(paths[key]);
        }
        nextPhotos.push(paths);
      }

      const result = await replacePhotoMigrationRecord(
        record.entity,
        record.slug,
        record.photos,
        nextPhotos
      );
      if (result.error) throw new Error(result.error);

      const backup: PhotoMigrationBackup = {
        entity: record.entity,
        slug: record.slug,
        oldPhotos: record.photos,
        newPhotos: nextPhotos,
        completedAt: new Date().toISOString(),
      };
      const nextBackups = [...readBackups(), backup];
      return persistBackups(nextBackups);
    } catch (error) {
      if (uploadedPaths.length) {
        const { error: cleanupError } = await supabase.storage.from("listing-photos").remove(uploadedPaths);
        if (cleanupError) {
          throw new Error(
            (error instanceof Error ? error.message : "Неизвестная ошибка.") +
            " Не удалось автоматически удалить временные файлы: " + cleanupError.message
          );
        }
      }
      throw error;
    }
  }

  async function startMigration() {
    if (!enabled || running || rollingBack || finished || records.length === 0) return;
    if (backups.length > exportedBackupCount) {
      window.alert("Сначала скачайте актуальный резервный JSON. После скачивания можно запускать следующую партию.");
      return;
    }
    if (!window.confirm(
      "Запустить следующую партию из " + batchRecords.length + " записей? Всего в очереди: " + records.length + ". Перед обновлением каждой записи будут загружены все три WebP-варианта. При ошибке новые файлы этой записи удаляются, старые ссылки остаются. После партии скачайте резервный JSON, затем обновите страницу для загрузки следующей партии."
    )) return;

    setRunning(true);
    setCompleted(0);
    setErrors([]);
    for (const record of batchRecords) {
      setCurrent(record.entity + " / " + record.slug);
      try {
        const backupSaved = await migrateRecord(record);
        if (!backupSaved) {
          setErrors((previous) => [...previous, record.entity + " / " + record.slug +
            ": фотографии обновлены в базе, но браузер не сохранил резервную копию. Пакет остановлен. Скачайте JSON-резервную копию из блока ниже, прежде чем продолжать."]);
          setCompleted((previous) => previous + 1);
          break;
        }
      } catch (error) {
        const message = error instanceof ImageProcessingError
          ? "Ошибка обработки изображения (" + error.code + ")."
          : error instanceof Error ? error.message : "Неизвестная ошибка.";
        setErrors((previous) => [...previous, record.entity + " / " + record.slug + ": " + message]);
        setCompleted((previous) => previous + 1);
        break;
      }
      setCompleted((previous) => previous + 1);
    }
    setCurrent("");
    setRunning(false);
    setFinished(true);
  }

  function downloadBackup() {
    const blob = new Blob([JSON.stringify({ version: 1, backups }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "stanstravel-photo-migration-backup.json";
    anchor.click();
    setExportedBackupCount(backups.length);
    URL.revokeObjectURL(url);
  }

  async function rollbackOne(backup: PhotoMigrationBackup) {
    if (rollingBack || running) return;
    if (!window.confirm(
      "Вернуть прежние ссылки для записи " + backup.entity + " / " + backup.slug +
      "? После успешного возврата новые файлы будут удалены. Старые файлы не затрагиваются."
    )) return;

    setRollingBack(true);
    try {
      const result = await rollbackPhotoMigrationRecord(backup);
      if (result.error) throw new Error(result.error);

      const supabase = createClient();
      const newPaths = backup.newPhotos.flatMap((photo) => [photo.thumb, photo.medium, photo.full]);
      const { error } = await supabase.storage.from("listing-photos").remove(newPaths);
      if (error) {
        setErrors((previous) => [...previous, backup.entity + " / " + backup.slug +
          ": ссылки восстановлены, но новые файлы не удалены: " + error.message]);
      }

      const next = readBackups().filter((item) =>
        !(item.entity === backup.entity && item.slug === backup.slug &&
          item.completedAt === backup.completedAt)
      );
      persistBackups(next);
    } catch (error) {
      setErrors((previous) => [...previous, "Откат " + backup.entity + " / " + backup.slug +
        ": " + (error instanceof Error ? error.message : "Неизвестная ошибка.")]);
    } finally {
      setRollingBack(false);
    }
  }

  const totalPhotos = records.reduce((sum, record) => sum + record.photos.length, 0);

  return (
    <section className="flex flex-col gap-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-md border border-ink/10 p-4">
          <p className="text-xs text-ink/50">Записей с фотографиями</p>
          <p className="mt-1 font-mono text-2xl">{records.length}</p>
        </div>
        <div className="rounded-md border border-ink/10 p-4">
          <p className="text-xs text-ink/50">Наборов фотографий</p>
          <p className="mt-1 font-mono text-2xl">{totalPhotos}</p>
        </div>
        <div className="rounded-md border border-ink/10 p-4">
          <p className="text-xs text-ink/50">Уже оптимизировано</p>
          <p className="mt-1 font-mono text-2xl">{alreadyMigratedRecords}</p>
        </div>
        <div className="rounded-md border border-ink/10 p-4">
          <p className="text-xs text-ink/50">Целевой размер вариантов</p>
          <p className="mt-1 font-mono text-2xl">20 / 60 / 100 KB</p>
        </div>
      </div>

      {(skippedRecords > 0 || legacyImageRows > 0) && (
        <div className="rounded-md border border-clay/30 p-4 text-sm">
          <p className="font-medium">Нужна отдельная проверка</p>
          <p className="mt-1 text-ink/70">
            Записей с нестандартной структурой массива фотографий: {skippedRecords}. Записей только с legacy-полем image: {legacyImageRows}. Они не включены в пакетную обработку, чтобы не повредить существующие ссылки.
          </p>
        </div>
      )}

      {!enabled && (
        <div className="rounded-md border border-ink/15 bg-ink/[0.03] p-4 text-sm">
          <p className="font-medium">Режим предварительной проверки</p>
          <p className="mt-1 text-ink/70">
            Миграция отключена защитным флагом. Сейчас доступен только просмотр состава записей; загрузка файлов и изменение базы заблокированы.
          </p>
        </div>
      )}

      {enabled && (
        <div className="rounded-md border border-clay/30 p-4 text-sm">
          <p className="font-medium">Режим миграции включён</p>
          <p className="mt-1 text-ink/70">
            Миграция выполняется партиями до 10 записей. После каждой партии скачайте резервный JSON и обновите страницу — список оставшихся записей обновится автоматически. При ошибке новые файлы незавершённой записи удаляются, старые ссылки остаются. Старые фотографии не удаляются.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void startMigration()}
          disabled={!enabled || running || rollingBack || finished || records.length === 0}
          className="rounded-md bg-indigo px-4 py-2 text-sm text-plaster transition-colors hover:bg-turquoise disabled:cursor-not-allowed disabled:opacity-40"
        >
          {running ? "Выполняется партия…" : "Запустить следующую партию (до 10 записей)"}
        </button>
        {finished && <span className="text-sm text-ink/70">Партия завершена. Скачайте резервный JSON, затем обновите страницу для следующей партии.</span>}
      </div>

      {(running || finished) && (
        <div className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between">
            <span>{running ? "Текущая запись: " + current : "Обработано записей"}</span>
            <span className="font-mono">{completed} / {batchRecords.length}</span>
          </div>
          <div className="h-2 overflow-hidden rounded bg-ink/10">
            <div className="h-full bg-turquoise transition-all" style={{ width: (batchRecords.length ? completed / batchRecords.length * 100 : 0) + "%" }} />
          </div>
        </div>
      )}

      {backups.length > 0 && (
        <div className="rounded-md border border-ink/15 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-medium">Резервные соответствия: {backups.length}</p>
              <p className="mt-1 text-ink/60">Скачайте файл и сохраните его отдельно до завершения проверки сайта.</p>
            </div>
            <button type="button" onClick={downloadBackup} className="rounded-md border border-ink/20 px-3 py-2 hover:bg-ink/5">
              Скачать резервный JSON
            </button>
          </div>
          {finished && exportedBackupCount < backups.length && (
            <p className="mt-2 text-clay">Перед следующей партией скачайте актуальный JSON со всеми {backups.length} резервными соответствиями.</p>
          )}
          {finished && errors.length === 0 && exportedBackupCount >= backups.length && records.length > batchRecords.length && (
            <button type="button" onClick={() => window.location.reload()} className="mt-3 rounded-md border border-ink/20 px-3 py-2 hover:bg-ink/5">
              Обновить список и перейти к следующей партии
            </button>
          )}
          {finished && errors.length === 0 && exportedBackupCount >= backups.length && records.length <= batchRecords.length && (
            <p className="mt-3 font-medium text-turquoise">Все доступные записи из текущего инвентаря обработаны. Перед финальной проверкой сохраните резервный JSON.</p>
          )}
          {backupStorageWarning && (
            <p className="mt-2 text-clay">Браузер не смог сохранить резервные данные локально. Скачайте JSON сейчас, прежде чем продолжать.</p>
          )}
          <ul className="mt-3 space-y-2">
            {backups.map((backup) => (
              <li key={backup.entity + "/" + backup.slug + "/" + backup.completedAt} className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-2">
                <span>{backup.entity} / {backup.slug}</span>
                <button
                  type="button"
                  disabled={running || rollingBack}
                  onClick={() => void rollbackOne(backup)}
                  className="rounded border border-red-700/30 px-2 py-1 text-red-800 disabled:opacity-40"
                >
                  {rollingBack ? "Откат…" : "Вернуть прежние фото"}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {errors.length > 0 && (
        <div className="rounded-md border border-red-700/20 p-4 text-sm">
          <p className="font-medium text-red-800">Ошибки ({errors.length})</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-red-800">
            {errors.map((error, index) => <li key={index}>{error}</li>)}
          </ul>
          <p className="mt-3 text-ink/60">
            Если ошибка возникла до обновления базы, прежние ссылки остаются активными. При неудачном удалении временных файлов это будет явно указано выше.
          </p>
        </div>
      )}
    </section>
  );
}
