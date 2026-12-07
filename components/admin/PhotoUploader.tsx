"use client";

import { useCallback, useRef, useState } from "react";
import { createClient } from "@/lib/auth/supabase-browser";
import { ImageProcessingError, processImageVariants } from "@/lib/photo-compress";
import { uploadListingPhoto, photoPublicUrl, MAX_PHOTO_SIZE, type Photo } from "@/lib/storage";
import { addTourPhoto, removeTourPhoto, reorderTourPhoto } from "@/app/admin/tours/photos";
import { addExcursionPhoto, removeExcursionPhoto, reorderExcursionPhoto } from "@/app/admin/excursions/photos";
import { addTransferPhoto, removeTransferPhoto, reorderTransferPhoto } from "@/app/admin/transfers/photos";

type PendingFile = {
  id: string;
  name: string;
  status: "uploading" | "done" | "error";
  message?: string;
};

const VARIANTS = [
  { key: "thumb", maxDimension: 320, maxBytes: 20_000, minDimension: 240 },
  { key: "medium", maxDimension: 768, maxBytes: 60_000, minDimension: 480 },
  { key: "full", maxDimension: 1280, maxBytes: 100_000, minDimension: 640 },
] as const;

const MAX_PHOTOS = 10;

function processingMessage(error: unknown): string {
  if (error instanceof ImageProcessingError) {
    if (error.code === "type") return "Этот формат нельзя безопасно обработать. Выберите обычное фото.";
    if (error.code === "size") return "Исходный файл больше 20 МБ.";
    if (error.code === "decode") return "Браузер не смог прочитать этот формат. Для HEIC/HEIF попробуйте сохранить фото как JPEG.";
    if (error.code === "limit") return "Не удалось уменьшить фото до нужного размера без чрезмерной потери качества.";
    return "Не удалось подготовить изображение WebP в этом браузере.";
  }
  return error instanceof Error ? error.message : "Не удалось загрузить фотографию.";
}

export function PhotoUploader({
  slug,
  entity,
  initialPhotos,
}: {
  slug?: string;
  entity: "tours" | "excursions" | "transfers";
  initialPhotos: Photo[];
}) {
  const [photos, setPhotos] = useState(initialPhotos);
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [limitWarning, setLimitWarning] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const countRef = useRef(initialPhotos.length);

  const addPhotoAction =
    entity === "tours" ? addTourPhoto : entity === "excursions" ? addExcursionPhoto : addTransferPhoto;
  const removePhotoAction =
    entity === "tours" ? removeTourPhoto : entity === "excursions" ? removeExcursionPhoto : removeTransferPhoto;
  const reorderPhotoAction =
    entity === "tours"
      ? reorderTourPhoto
      : entity === "excursions"
        ? reorderExcursionPhoto
        : reorderTransferPhoto;

  const processFile = useCallback(
    async (file: File, id: string) => {
      const uploadedPaths: string[] = [];
      try {
        if (file.size > MAX_PHOTO_SIZE) throw new ImageProcessingError("size");
        const variants = await processImageVariants(file, VARIANTS);
        const supabase = createClient();
        const stamp = Date.now() + "-" + Math.random().toString(36).slice(2, 8);
        const paths = {
          thumb: entity + "/" + slug + "/" + stamp + "-thumb.webp",
          medium: entity + "/" + slug + "/" + stamp + "-medium.webp",
          full: entity + "/" + slug + "/" + stamp + "-full.webp",
        };

        for (const key of ["thumb", "medium", "full"] as const) {
          await uploadListingPhoto(supabase, paths[key], variants[key]);
          uploadedPaths.push(paths[key]);
        }

        const result = await addPhotoAction(slug!, paths);
        if (result.error) throw new Error(result.error);

        setPhotos((previous) => [
          ...previous,
          {
            thumb: photoPublicUrl(paths.thumb),
            medium: photoPublicUrl(paths.medium),
            full: photoPublicUrl(paths.full),
          },
        ]);
        setPending((previous) => previous.map((item) => item.id === id ? { ...item, status: "done" } : item));
      } catch (error) {
        if (uploadedPaths.length) {
          const supabase = createClient();
          await supabase.storage.from("listing-photos").remove(uploadedPaths);
        }
        countRef.current = Math.max(photos.length, countRef.current - 1);
        setPending((previous) => previous.map((item) => item.id === id
          ? { ...item, status: "error", message: processingMessage(error) }
          : item));
      }
    },
    [slug, entity, addPhotoAction, photos.length]
  );

  const handleFiles = useCallback(
    (fileList: FileList | File[]) => {
      if (!slug) return;
      const files = Array.from(fileList);
      const remaining = Math.max(0, MAX_PHOTOS - countRef.current);
      const accepted = files.slice(0, remaining);
      const rejectedCount = files.length - accepted.length;
      setLimitWarning(
        rejectedCount > 0
          ? "Лимит — 10 фотографий на одну запись. Остальные файлы не добавлены."
          : null
      );
      if (!accepted.length) return;

      countRef.current += accepted.length;
      const newPending = accepted.map((file) => ({
        id: Date.now() + "-" + Math.random().toString(36).slice(2),
        name: file.name,
        status: "uploading" as const,
      }));
      setPending((previous) => [...previous, ...newPending]);

      // One source image at a time: safer for mobile memory and CPU.
      let next = 0;
      const runNext = () => {
        if (next >= accepted.length) return;
        const index = next++;
        void processFile(accepted[index], newPending[index].id).finally(runNext);
      };
      runNext();
    },
    [processFile, slug]
  );

  const handleRemove = async (index: number) => {
    if (!slug || !window.confirm("Удалить это фото?")) return;
    const result = await removePhotoAction(slug, index);
    if (result.error) {
      window.alert("Не удалось удалить: " + result.error);
      return;
    }
    setPhotos((previous) => previous.filter((_, photoIndex) => photoIndex !== index));
    countRef.current -= 1;
    setLimitWarning(null);
  };

  const handleMove = async (from: number, to: number) => {
    if (!slug || to < 0 || to >= photos.length || from === to) return;
    const previous = photos;
    const next = [...photos];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setPhotos(next);
    const result = await reorderPhotoAction(slug, from, to);
    if (result.error) {
      setPhotos(previous);
      window.alert("Не удалось изменить порядок: " + result.error);
    }
  };

  if (!slug) {
    return <p className="rounded-md border border-dashed border-ink/20 px-4 py-6 text-center text-sm text-ink/60">Сначала сохраните запись — фотографии можно будет загрузить после этого.</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      {photos.length > 0 && (
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
          {photos.map((photo, index) => (
            <div
              key={photo.thumb + index}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                if (dragIndex !== null) void handleMove(dragIndex, index);
                setDragIndex(null);
              }}
              onDragEnd={() => setDragIndex(null)}
              className="group relative cursor-grab active:cursor-grabbing"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.thumb} alt="" className="h-20 w-full rounded-md object-cover" />
              {index === 0 && <span className="absolute bottom-1 left-1 rounded bg-ink/75 px-1.5 py-0.5 text-[10px] text-plaster">Главное</span>}
              <button type="button" onClick={() => void handleRemove(index)} aria-label="Удалить фото" className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-ink text-center text-xs leading-6 text-plaster hover:bg-red-700">×</button>
              <div className="absolute inset-x-1 bottom-1 flex justify-between">
                <button type="button" onClick={() => void handleMove(index, index - 1)} disabled={index === 0} aria-label="Сдвинуть влево" className="h-5 w-5 rounded-full bg-ink text-center text-xs leading-5 text-plaster disabled:opacity-30">‹</button>
                <button type="button" onClick={() => void handleMove(index, index + 1)} disabled={index === photos.length - 1} aria-label="Сдвинуть вправо" className="h-5 w-5 rounded-full bg-ink text-center text-xs leading-5 text-plaster disabled:opacity-30">›</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div
        onDragOver={(event) => { event.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          if (event.dataTransfer.files.length) handleFiles(event.dataTransfer.files);
        }}
        className={"rounded-md border-2 border-dashed px-4 py-6 text-center text-sm transition-colors " + (dragOver ? "border-turquoise bg-turquoise/5" : "border-ink/20")}
      >
        <p className="mb-2 text-ink/60">Перетащите фотографии сюда или выберите файлы</p>
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp,image/tiff,image/heic,image/heif"
          onChange={(event) => {
            if (event.target.files?.length) handleFiles(event.target.files);
            event.target.value = "";
          }}
          className="text-sm"
        />
        <p className="mt-2 text-xs text-ink/50">JPEG, PNG, WebP, AVIF, GIF, BMP, TIFF и HEIC/HEIF (если поддерживается браузером). До 20 МБ на исходный файл. SVG не принимается. GIF сохраняется как статичное изображение.</p>
      </div>

      {limitWarning && <p className="text-sm text-clay">{limitWarning}</p>}
      {pending.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm">
          {pending.map((item) => (
            <li key={item.id} className="flex items-center gap-2">
              <span className="max-w-xs truncate">{item.name}</span>
              {item.status === "uploading" && <span className="text-ink/50">Обрабатывается и загружается…</span>}
              {item.status === "done" && <span className="text-turquoise">Готово</span>}
              {item.status === "error" && <span className="text-red-700">Ошибка: {item.message}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
