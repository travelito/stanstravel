"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/auth/supabase-server";
import { revalidateReviewPaths } from "@/lib/revalidate";
import {
  MAX_REVIEW_PHOTOS,
  REVIEW_BUCKET,
  isListingType,
  type ReviewListingType,
  type ReviewPhoto,
  type ReviewStatus,
} from "@/lib/reviews";

const URL_RE = /(https?:\/\/|www\.)/i;

// "YYYY-MM-DD" from a date input -> timestamp shown as the review date.
// Noon UTC keeps the calendar day the same in every time zone.
function publishedAtFromDate(value: FormDataEntryValue | null): string | null {
  const s = text(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

type Listing = { type: ReviewListingType | null; slug: string | null };

function parseTarget(value: FormDataEntryValue | null): Listing {
  const s = String(value ?? "");
  const [type, ...rest] = s.split(":");
  if (!s || !isListingType(type)) return { type: null, slug: null };
  return { type, slug: rest.join(":") };
}

function text(value: FormDataEntryValue | null): string {
  return String(value ?? "").trim();
}
function nullable(value: FormDataEntryValue | null): string | null {
  return text(value) || null;
}

function reviewFields(formData: FormData): { fields: Record<string, unknown>; listing: Listing } | { error: string } {
  const name = text(formData.get("author_name"));
  const body = text(formData.get("body"));
  const rating = Number(formData.get("rating"));
  if (name.length < 2 || name.length > 60) return { error: "Имя: от 2 до 60 знаков." };
  if (body.length < 10 || body.length > 2000) return { error: "Текст: от 10 до 2000 знаков." };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "Оценка: от 1 до 5." };
  if (URL_RE.test(name) || URL_RE.test(body)) return { error: "Ссылки в имени и тексте не допускаются." };

  const listing = parseTarget(formData.get("target"));
  const reply = nullable(formData.get("owner_reply"));
  return {
    listing,
    fields: {
      author_name: name,
      author_country: nullable(formData.get("author_country")),
      rating,
      body,
      locale: text(formData.get("locale")) === "en" ? "en" : "ru",
      listing_type: listing.type,
      listing_slug: listing.slug,
      owner_reply: reply,
      admin_note: nullable(formData.get("admin_note")),
    },
  };
}

export async function updateReview(formData: FormData) {
  const id = text(formData.get("id"));
  const parsed = reviewFields(formData);
  if ("error" in parsed) redirect(`/admin/reviews/${id}?error=${encodeURIComponent(parsed.error)}`);

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("reviews")
    .select("listing_type, listing_slug, owner_reply")
    .eq("id", id)
    .maybeSingle();

  const fields = { ...parsed.fields } as Record<string, unknown>;
  const shownDate = publishedAtFromDate(formData.get("published_date"));
  if (shownDate) fields.published_at = shownDate;
  // Stamp the reply date only when the reply text actually changes.
  if (fields.owner_reply !== (before?.owner_reply ?? null)) {
    fields.owner_reply_at = fields.owner_reply ? new Date().toISOString() : null;
  }

  const { data, error } = await supabase.from("reviews").update(fields).eq("id", id).select("id");
  if (error || !data?.length) {
    redirect(`/admin/reviews/${id}?error=${encodeURIComponent(error?.message ?? "Не удалось сохранить")}`);
  }

  await revalidateReviewPaths({ type: before?.listing_type ?? null, slug: before?.listing_slug ?? null }, id);
  await revalidateReviewPaths(parsed.listing, id);
  redirect(`/admin/reviews/${id}?saved=1`);
}

export async function createReview(formData: FormData) {
  const parsed = reviewFields(formData);
  if ("error" in parsed) redirect(`/admin/reviews/new?error=${encodeURIComponent(parsed.error)}`);

  const supabase = await createClient();
  const id = crypto.randomUUID();
  const { error } = await supabase.from("reviews").insert({
    id,
    ...parsed.fields,
    source: "admin",
    status: "pending",
    consent: formData.get("consent") === "on",
  });
  if (error) {
    const msg = /consent/i.test(error.message) ? "Нужно подтвердить согласие автора на публикацию." : error.message;
    redirect(`/admin/reviews/new?error=${encodeURIComponent(msg)}`);
  }
  await revalidateReviewPaths(parsed.listing, id);
  redirect(`/admin/reviews/${id}`);
}

export async function setReviewStatus(formData: FormData) {
  const id = text(formData.get("id"));
  const status = text(formData.get("status")) as ReviewStatus;
  const back = text(formData.get("back")) || "/admin/reviews";
  if (!["pending", "approved", "rejected"].includes(status)) redirect(back);

  const supabase = await createClient();
  const update: Record<string, unknown> = { status };
  const shownDate = publishedAtFromDate(formData.get("published_date"));
  if (status === "approved" && shownDate) update.published_at = shownDate;
  const { data } = await supabase
    .from("reviews")
    .update(update)
    .eq("id", id)
    .select("listing_type, listing_slug")
    .maybeSingle();

  await revalidateReviewPaths(
    { type: data?.listing_type ?? null, slug: data?.listing_slug ?? null },
    id,
    status === "approved"
  );
  redirect(back);
}

function allPhotoPaths(photos: ReviewPhoto[]): string[] {
  return photos.flatMap((p) => [p.thumb, p.full]);
}

export async function deleteReview(formData: FormData) {
  const id = text(formData.get("id"));
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviews")
    .select("photos, listing_type, listing_slug")
    .eq("id", id)
    .maybeSingle();

  if (data) {
    const paths = allPhotoPaths((data.photos ?? []) as ReviewPhoto[]);
    if (paths.length) await supabase.storage.from(REVIEW_BUCKET).remove(paths);
    await supabase.from("reviews").delete().eq("id", id);
    await revalidateReviewPaths({ type: data.listing_type, slug: data.listing_slug }, id);
  }
  redirect("/admin/reviews");
}

export async function addReviewPhotos(id: string, photos: ReviewPhoto[]): Promise<{ error?: string }> {
  const prefix = `reviews/${id}/`;
  const bad = photos.some(
    (p) => !p.thumb.startsWith(prefix) || !p.full.startsWith(prefix) || !p.thumb.endsWith(".webp") || !p.full.endsWith(".webp")
  );
  if (bad) return { error: "Недопустимый путь к фото." };

  const supabase = await createClient();
  const { data } = await supabase
    .from("reviews")
    .select("photos, listing_type, listing_slug")
    .eq("id", id)
    .maybeSingle();
  if (!data) return { error: "Отзыв не найден." };

  const current = (data.photos ?? []) as ReviewPhoto[];
  if (current.length + photos.length > MAX_REVIEW_PHOTOS) return { error: "Не больше 5 фото." };

  const { error } = await supabase
    .from("reviews")
    .update({ photos: [...current, ...photos] })
    .eq("id", id);
  if (error) return { error: error.message };

  await revalidateReviewPaths({ type: data.listing_type, slug: data.listing_slug }, id);
  return {};
}

export async function removeReviewPhoto(id: string, index: number): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviews")
    .select("photos, listing_type, listing_slug")
    .eq("id", id)
    .maybeSingle();
  if (!data) return { error: "Отзыв не найден." };

  const current = (data.photos ?? []) as ReviewPhoto[];
  const target = current[index];
  if (!target) return { error: "Фото не найдено." };

  const { error } = await supabase
    .from("reviews")
    .update({ photos: current.filter((_, i) => i !== index) })
    .eq("id", id);
  if (error) return { error: error.message };

  await supabase.storage.from(REVIEW_BUCKET).remove([target.thumb, target.full]);
  await revalidateReviewPaths({ type: data.listing_type, slug: data.listing_slug }, id);
  return {};
}
