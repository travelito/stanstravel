"use client";

import { useState } from "react";
import { createClient } from "@/lib/auth/supabase-browser";
import { REVIEW_BUCKET, MAX_REVIEW_PHOTOS, reviewPhotoUrl, type ReviewPhoto } from "@/lib/reviews";
import { ReviewPhotoPicker, type PickedPhoto } from "@/components/ReviewPhotoPicker";
import { addReviewPhotos, removeReviewPhoto } from "@/app/admin/reviews/actions";

// Admin: delete, add or replace (delete + add) the photos of one review.
// New photos go through the same in-browser WebP <= 100 KB compression.
export function ReviewPhotoManager({ reviewId, initial }: { reviewId: string; initial: ReviewPhoto[] }) {
  const [photos, setPhotos] = useState(initial);
  const [picked, setPicked] = useState<PickedPhoto[]>([]);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pickerKey, setPickerKey] = useState(0);

  const remove = async (index: number) => {
    if (!window.confirm("Удалить это фото?")) return;
    const res = await removeReviewPhoto(reviewId, index);
    if (res.error) return setMessage(res.error);
    setPhotos((p) => p.filter((_, i) => i !== index));
    setMessage(null);
  };

  const upload = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const stamp = Date.now();
      const uploaded: ReviewPhoto[] = [];
      for (const [i, p] of picked.entries()) {
        const base = `reviews/${reviewId}/${stamp}-${i}`;
        for (const [kind, blob] of [["full", p.full], ["thumb", p.thumb]] as const) {
          const { error } = await supabase.storage
            .from(REVIEW_BUCKET)
            .upload(`${base}-${kind}.webp`, blob, { contentType: "image/webp", cacheControl: "31536000" });
          if (error) throw new Error(error.message);
        }
        uploaded.push({ full: `${base}-full.webp`, thumb: `${base}-thumb.webp` });
      }
      const res = await addReviewPhotos(reviewId, uploaded);
      if (res.error) throw new Error(res.error);
      setPhotos((prev) => [...prev, ...uploaded]);
      setPicked([]);
      setPickerKey((k) => k + 1);
    } catch (e) {
      setMessage(`Не удалось загрузить: ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {photos.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {photos.map((p, i) => (
            <li key={p.full} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={reviewPhotoUrl(p.thumb)} alt="" width={96} height={96} className="h-24 w-24 rounded-md object-cover" />
              <button
                type="button"
                onClick={() => remove(i)}
                aria-label="Удалить фото"
                className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-ink text-xs leading-6 text-plaster hover:bg-red-700"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {photos.length < MAX_REVIEW_PHOTOS && (
        <>
          <ReviewPhotoPicker
            key={pickerKey}
            locale="ru"
            existingCount={photos.length}
            onChange={setPicked}
            onBusyChange={setBusy}
          />
          {picked.length > 0 && (
            <button
              type="button"
              onClick={upload}
              disabled={busy || saving}
              className="self-start rounded-md bg-indigo px-4 py-2 text-plaster hover:bg-turquoise disabled:opacity-60"
            >
              {saving ? "Загружается…" : `Загрузить фото (${picked.length})`}
            </button>
          )}
        </>
      )}
      {message && <p className="text-sm text-red-700">{message}</p>}
    </div>
  );
}
