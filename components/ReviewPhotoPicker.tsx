"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { MAX_REVIEW_PHOTOS } from "@/lib/reviews";
import { processReviewPhoto, ReviewPhotoError } from "@/lib/review-photo";

export type PickedPhoto = {
  id: string;
  previewUrl: string;
  full: Blob;
  thumb: Blob;
};

type Item =
  | { id: string; state: "processing"; name: string }
  | { id: string; state: "error"; name: string; message: string }
  | ({ state: "ready"; name: string } & PickedPhoto);

const ERR_KEY: Record<ReviewPhotoError["code"], string> = {
  read: "reviewPhotoErrRead",
  heic: "reviewPhotoErrHeic",
  webp: "reviewPhotoErrWebp",
  size: "reviewPhotoErrSize",
};

// Choose photos, shrink them to WebP <= 100 KB in the browser and show a
// preview before anything is sent. Reports the ready photos to the parent.
export function ReviewPhotoPicker({
  locale,
  maxPhotos = MAX_REVIEW_PHOTOS,
  existingCount = 0,
  onChange,
  onBusyChange,
}: {
  locale: Locale;
  maxPhotos?: number;
  existingCount?: number;
  onChange: (photos: PickedPhoto[]) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [limitMsg, setLimitMsg] = useState(false);
  const itemsRef = useRef<Item[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        if (item.state === "ready") URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const publish = (next: Item[]) => {
    itemsRef.current = next;
    setItems(next);
    onChange(next.filter((i): i is Extract<Item, { state: "ready" }> => i.state === "ready"));
    onBusyChange?.(next.some((i) => i.state === "processing"));
  };

  const handleFiles = async (list: FileList) => {
    const room = Math.max(0, maxPhotos - existingCount - itemsRef.current.filter((i) => i.state !== "error").length);
    const files = Array.from(list);
    setLimitMsg(files.length > room);
    // One at a time keeps memory low on phones.
    for (const file of files.slice(0, room)) {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      publish([...itemsRef.current, { id, state: "processing", name: file.name }]);
      try {
        const { full, thumb } = await processReviewPhoto(file);
        const ready: Item = { id, state: "ready", name: file.name, previewUrl: URL.createObjectURL(thumb), full, thumb };
        publish(itemsRef.current.map((i) => (i.id === id ? ready : i)));
      } catch (e) {
        const code = e instanceof ReviewPhotoError ? e.code : "read";
        publish(
          itemsRef.current.map((i) =>
            i.id === id ? { id, state: "error", name: file.name, message: t(locale, ERR_KEY[code]) } : i
          )
        );
      }
    }
  };

  const remove = (id: string) => {
    const target = itemsRef.current.find((i) => i.id === id);
    if (target && target.state === "ready") URL.revokeObjectURL(target.previewUrl);
    publish(itemsRef.current.filter((i) => i.id !== id));
    setLimitMsg(false);
  };

  const full = existingCount + items.filter((i) => i.state !== "error").length >= maxPhotos;

  return (
    <div className="flex flex-col gap-3">
      {items.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {items.map((item) => (
            <li key={item.id} className="relative">
              {item.state === "ready" && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.previewUrl} alt="" width={96} height={96} className="h-24 w-24 rounded-md object-cover" />
                  <span className="absolute bottom-1 left-1 rounded bg-ink/70 px-1 font-mono text-[10px] text-plaster">
                    {Math.max(1, Math.round(item.full.size / 1024))} KB
                  </span>
                </>
              )}
              {item.state === "processing" && (
                <div className="flex h-24 w-24 items-center justify-center rounded-md border border-dashed border-ink/30 px-1 text-center text-xs text-ink/60">
                  {t(locale, "reviewPhotoProcessing")}
                </div>
              )}
              {item.state === "error" && (
                <div className="h-24 w-44 overflow-hidden rounded-md border border-red-300 bg-red-50 p-2 text-xs text-red-800">
                  {item.message}
                </div>
              )}
              {item.state !== "processing" && (
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  aria-label={t(locale, "reviewPhotoRemove")}
                  className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-ink text-xs leading-6 text-plaster hover:bg-red-700"
                >
                  ×
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          id="review-photo-input"
          onChange={(e) => {
            if (e.target.files?.length) void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <label
          htmlFor="review-photo-input"
          className={`inline-block cursor-pointer rounded-md border border-indigo px-4 py-2 text-sm text-indigo hover:bg-indigo hover:text-plaster ${
            full ? "pointer-events-none opacity-50" : ""
          }`}
        >
          {t(locale, "reviewAddPhotos")}
        </label>
      </div>
      {limitMsg && <p className="text-sm text-clay">{t(locale, "reviewPhotoMax")}</p>}
    </div>
  );
}
