"use client";

import { useState } from "react";
import { createClient } from "@/lib/auth/supabase-browser";
import { ImageProcessingError, processImageVariants } from "@/lib/photo-compress";
import { photoPublicUrl, type Photo } from "@/lib/storage";
import {
  replacePhotoMigrationRecord,
  type PhotoMigrationRecord,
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
}: {
  records: PhotoMigrationRecord[];
  enabled: boolean;
  skippedRecords: number;
  legacyImageRows: number;
  alreadyMigratedRecords: number;
}) {
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [current, setCurrent] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);

  async function migrateRecord(record: PhotoMigrationRecord) {
    const supabase = createClient();
    const nextPhotos: Photo[] = [];

    for (let index = 0; index < record.photos.length; index += 1) {
      const photo = record.photos[index];
      const response = await fetch(photoPublicUrl(photo.full), { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Не удалось скачать исходник " + photo.full + " (HTTP " + response.status + ").");
      }

      const sourceBlob = await response.blob();
      const sourceFile = new File([sourceBlob], "source-image.webp", {
        type: sourceBlob.type.startsWith("image/") ? sourceBlob.type : "image/webp",
      });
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
          { contentType: "image/webp", cacheControl: "31536000" }
        );
        if (error) throw new Error("Ошибка загрузки варианта " + key + ": " + error.message);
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
  }

  async function startMigration() {
    if (!enabled || running || finished) return;
    if (!window.confirm(
      "Запустить пакетную оптимизацию? Будут созданы новые WebP-файлы и обновлены ссылки в базе. Старые файлы останутся без изменений для отката."
    )) return;

    setRunning(true);
    setCompleted(0);
    setErrors([]);
    for (const record of records) {
      setCurrent(record.entity + " / " + record.slug);
      try {
        await migrateRecord(record);
      } catch (error) {
        const message = error instanceof ImageProcessingError
          ? "Ошибка обработки изображения (" + error.code + ")."
          : error instanceof Error ? error.message : "Неизвестная ошибка.";
        setErrors((previous) => [...previous, record.entity + " / " + record.slug + ": " + message]);
      }
      setCompleted((previous) => previous + 1);
    }
    setCurrent("");
    setRunning(false);
    setFinished(true);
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
            Миграция отключена защитным флагом. Сейчас можно проверить состав записей; загрузка файлов и изменение базы заблокированы.
          </p>
        </div>
      )}

      {enabled && (
        <div className="rounded-md border border-clay/30 p-4 text-sm">
          <p className="font-medium">Режим миграции включён</p>
          <p className="mt-1 text-ink/70">
            Каждый объект обрабатывается последовательно. Сначала загружаются все три новых варианта, затем одной операцией обновляется массив фотографий записи. Старые объекты не удаляются.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void startMigration()}
          disabled={!enabled || running || finished || records.length === 0}
          className="rounded-md bg-indigo px-4 py-2 text-sm text-plaster transition-colors hover:bg-turquoise disabled:cursor-not-allowed disabled:opacity-40"
        >
          {running ? "Выполняется…" : "Запустить пакетную оптимизацию"}
        </button>
        {finished && <span className="text-sm text-ink/70">Обработка завершена. Проверьте список ошибок ниже.</span>}
      </div>

      {(running || finished) && (
        <div className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between">
            <span>{running ? "Текущая запись: " + current : "Обработано записей"}</span>
            <span className="font-mono">{completed} / {records.length}</span>
          </div>
          <div className="h-2 overflow-hidden rounded bg-ink/10">
            <div className="h-full bg-turquoise transition-all" style={{ width: (records.length ? completed / records.length * 100 : 0) + "%" }} />
          </div>
        </div>
      )}

      {errors.length > 0 && (
        <div className="rounded-md border border-red-700/20 p-4 text-sm">
          <p className="font-medium text-red-800">Записи, которые не удалось обработать ({errors.length})</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-red-800">
            {errors.map((error, index) => <li key={index}>{error}</li>)}
          </ul>
          <p className="mt-3 text-ink/60">
            Старые ссылки в базе для этих записей не менялись. Новые файлы, загруженные до ошибки, не удаляются автоматически.
          </p>
        </div>
      )}
    </section>
  );
}
