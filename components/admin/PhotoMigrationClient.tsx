"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/auth/supabase-browser";
import { ImageProcessingError, processImageVariants } from "@/lib/photo-compress";
import { photoPublicUrl, type Photo } from "@/lib/storage";
import {
  replacePhotoMigrationRecord,
  rollbackPhotoMigrationRecord,
  createPhotoMigrationBackup,
  completePhotoMigrationBackup,
  deletePendingPhotoMigrationBackup,
  listPhotoMigrationBackups,
  type PhotoMigrationBackup,
  type PhotoMigrationRecord,
  type PhotoMigrationStats,
} from "@/app/admin/tools/photo-migration/actions";

const SPECS = [
  { key: "thumb", maxDimension: 320, maxBytes: 20_000, minDimension: 240 },
  { key: "medium", maxDimension: 768, maxBytes: 60_000, minDimension: 480 },
  { key: "full", maxDimension: 1280, maxBytes: 100_000, minDimension: 640 },
] as const;
function makeToken() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Date.now() + "-" + Math.random().toString(36).slice(2, 10);
}

export function PhotoMigrationClient({
  records,
  enabled,
  skippedRecords,
  legacyImageRows,
  alreadyMigratedRecords,
  stats,
}: {
  records: PhotoMigrationRecord[];
  enabled: boolean;
  skippedRecords: number;
  legacyImageRows: number;
  alreadyMigratedRecords: number;
  stats: PhotoMigrationStats;
}) {
  const [running, setRunning] = useState(false);
  const [rollingBack, setRollingBack] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [current, setCurrent] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const [backups, setBackups] = useState<PhotoMigrationBackup[]>([]);
  const batchRecords = records.slice(0, 10);

  useEffect(() => {
    void listPhotoMigrationBackups().then((result) => {
      if (result.error) {
        setErrors((previous) => [...previous, result.error!]);
        return;
      }
      setBackups(result.backups);
    });
  }, []);

  async function migrateRecord(record: PhotoMigrationRecord): Promise<boolean> {
    const supabase = createClient();
    const nextPhotos: Photo[] = [];
    const uploadedPaths: string[] = [];
    let databaseUpdated = false;
    let preserveUploadedFiles = false;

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

      const backupResult = await createPhotoMigrationBackup(
        record.entity, record.slug, record.photos, nextPhotos
      );
      if (backupResult.error || !backupResult.backup) {
        throw new Error(backupResult.error ?? "Не удалось создать резервную запись.");
      }
      const backup = backupResult.backup;
      setBackups((previous) => [...previous, backup]);

      const result = await replacePhotoMigrationRecord(
        record.entity, record.slug, record.photos, nextPhotos
      );
      if (result.error) {
        const cleanupBackup = await deletePendingPhotoMigrationBackup(backup.id);
        if (cleanupBackup.error) {
          preserveUploadedFiles = true;
          throw new Error(result.error + " " + cleanupBackup.error + " Новые файлы оставлены, так как резервная запись не была удалена.");
        }
        setBackups((previous) => previous.filter((item) => item.id !== backup.id));
        throw new Error(result.error);
      }
      databaseUpdated = true;

      const completedBackup = await completePhotoMigrationBackup(backup.id);
      if (completedBackup.error) {
        throw new Error("Фотографии обновлены, резервная копия уже находится в Supabase со статусом pending. " + completedBackup.error + " Не запускайте эту запись повторно; проверьте журнал.");
      }
      setBackups((previous) => previous.map((item) =>
        item.id === backup.id ? { ...item, status: "completed" as const, completedAt: new Date().toISOString() } : item
      ));
      return true;
    } catch (error) {
      if (uploadedPaths.length && !databaseUpdated && !preserveUploadedFiles) {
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
    if (!window.confirm(
      "Запустить оптимизацию для текущей партии из " + batchRecords.length + " записей? Остальные " +
      Math.max(0, records.length - batchRecords.length) + " записей останутся нетронутыми до следующих партий. Перед обновлением каждой записи будут загружены все три WebP-варианта. При ошибке новые файлы этой записи удаляются, старые ссылки остаются. Партия остановится при первой ошибке. Резервные соответствия автоматически сохраняются в Supabase; скачивать JSON вручную не требуется."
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
      const result = await rollbackPhotoMigrationRecord(backup.id);
      if (result.error) throw new Error(result.error);

      const supabase = createClient();
      const newPaths = (result.newPhotos ?? []).flatMap((photo) => [photo.thumb, photo.medium, photo.full]);
      const { error } = await supabase.storage.from("listing-photos").remove(newPaths);
      if (error) {
        setErrors((previous) => [...previous, backup.entity + " / " + backup.slug +
          ": ссылки восстановлены, но новые файлы не удалены: " + error.message]);
      }

      const refreshed = await listPhotoMigrationBackups();
      if (!refreshed.error) setBackups(refreshed.backups);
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
          <p className="text-xs text-ink/50">Всего фотографий</p>
          <p className="mt-1 font-mono text-2xl">{stats.totalPhotos}</p>
          <p className="mt-1 text-xs text-ink/50">{stats.totalRecords} карточек</p>
        </div>
        <div className="rounded-md border border-ink/10 p-4">
          <p className="text-xs text-ink/50">Оптимизировано фотографий</p>
          <p className="mt-1 font-mono text-2xl">{stats.optimizedPhotos}</p>
          <p className="mt-1 text-xs text-ink/50">{stats.optimizedRecords} карточек</p>
        </div>
        <div className="rounded-md border border-ink/10 p-4">
          <p className="text-xs text-ink/50">Осталось оптимизировать</p>
          <p className="mt-1 font-mono text-2xl">{stats.remainingPhotos}</p>
          <p className="mt-1 text-xs text-ink/50">{stats.remainingRecords} карточек</p>
        </div>
        <div className="rounded-md border border-ink/10 p-4">
          <p className="text-xs text-ink/50">Резервные копии</p>
          <p className="mt-1 font-mono text-2xl">{stats.completedBackupRecords} / {stats.totalRecords}</p>
          <p className="mt-1 text-xs text-ink/50">карточек с фотографиями</p>
        </div>
      </div>

      {stats.recordsWithoutBackup > 0 && (
        <div className="rounded-md border border-clay/30 p-4 text-sm">
          <p className="font-medium">Неполное покрытие резервными копиями</p>
          <p className="mt-1 text-ink/70">
            Для {stats.recordsWithoutBackup} оптимизированных карточек нет завершённого резервного соответствия в Supabase. Не запускайте повторную миграцию этих фотографий. Исходные файлы сохранены; восстановление точных старых ссылок требует отдельной сверки.
          </p>
        </div>
      )}
      {(stats.legacyImageRows > 0 || stats.invalidPhotoRecords > 0) && (
        <div className="rounded-md border border-clay/30 p-4 text-sm">
          <p className="font-medium">Записи вне стандартной миграции</p>
          <p className="mt-1 text-ink/70">
            Legacy-поле image: {stats.legacyImageRows}. Записи с некорректным массивом фотографий: {stats.invalidPhotoRecords}. Они не включены в общий счётчик наборов фотографий.
          </p>
        </div>
      )}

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
            Обработка идёт партиями до 10 записей. Остальные записи не затрагиваются до следующих запусков. При ошибке новые файлы незавершённой записи удаляются, старые ссылки остаются, а текущая партия останавливается. Перед обновлением записи резервная пара ссылок сохраняется в Supabase.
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
          {running ? "Выполняется партия…" : "Запустить партию (до 10 записей)"}
        </button>
        {finished && <span className="text-sm text-ink/70">{errors.length ? "Партия остановлена из-за ошибки. Исправьте её перед следующим запуском." : "Партия завершена. Резервные данные уже сохранены в Supabase. Обновите страницу для загрузки следующей партии."}</span>}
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
              <p className="mt-1 text-ink/60">Резервные соответствия автоматически хранятся в Supabase и не зависят от браузера.</p>
            </div>
            <button type="button" onClick={downloadBackup} className="rounded-md border border-ink/20 px-3 py-2 hover:bg-ink/5">
              Скачать резервный JSON
            </button>
          </div>
          <ul className="mt-3 space-y-2">
            {backups.filter((backup) => backup.status !== "rolled_back").map((backup) => (
              <li key={backup.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-2">
                <span>{backup.entity} / {backup.slug} <span className="text-ink/50">({backup.status})</span></span>
                <button
                  type="button"
                  disabled={running || rollingBack || backup.status !== "completed"}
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
