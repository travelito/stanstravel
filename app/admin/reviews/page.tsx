import Link from "next/link";
import { createClient } from "@/lib/auth/supabase-server";
import { reviewPhotoUrl, type ReviewPhoto } from "@/lib/reviews";
import { setReviewStatus, deleteReview } from "@/app/admin/reviews/actions";
import { ConfirmSubmitButton } from "@/components/admin/ConfirmSubmitButton";

export const dynamic = "force-dynamic";

const TABS = [
  ["pending", "На проверке"],
  ["approved", "Одобрены"],
  ["rejected", "Отклонены"],
  ["all", "Все"],
] as const;

export default async function AdminReviewsPage({ searchParams }: { searchParams: { status?: string } }) {
  const status = TABS.some(([k]) => k === searchParams.status) ? searchParams.status! : "pending";
  const supabase = await createClient();

  let query = supabase
    .from("reviews")
    .select("id,status,source,created_at,listing_type,listing_slug,author_name,rating,body,photos")
    .order("created_at", { ascending: false })
    .limit(200);
  if (status !== "all") query = query.eq("status", status);
  const { data: reviews, error } = await query;

  const { data: counts } = await supabase.from("reviews").select("status");
  const count = (s: string) => (counts ?? []).filter((r) => s === "all" || r.status === s).length;
  const back = `/admin/reviews?status=${status}`;

  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-2xl">Отзывы</h1>
        <Link href="/admin/reviews/new" className="rounded-md bg-indigo px-4 py-2 text-plaster hover:bg-turquoise">
          + Добавить отзыв вручную
        </Link>
      </div>

      <div className="mb-6 flex flex-wrap gap-2 text-sm">
        {TABS.map(([key, label]) => (
          <Link
            key={key}
            href={`/admin/reviews?status=${key}`}
            className={`rounded-full border px-4 py-1.5 ${
              status === key ? "border-indigo bg-indigo text-plaster" : "border-ink/20 hover:border-turquoise"
            }`}
          >
            {label} ({count(key)})
          </Link>
        ))}
      </div>

      {error && <p className="text-red-700">Ошибка: {error.message}</p>}
      {reviews && reviews.length === 0 && <p className="text-ink/60">Здесь пока пусто.</p>}

      <ul className="flex flex-col gap-4">
        {(reviews ?? []).map((r) => (
          <li key={r.id} className="rounded-lg border border-ink/10 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span>
                <b>{r.author_name}</b> · {"★".repeat(r.rating)}
                {"☆".repeat(5 - r.rating)}
              </span>
              <span className="font-mono text-xs text-ink/60">
                {new Date(r.created_at).toLocaleString("ru-RU")} ·{" "}
                {r.listing_type ? `${r.listing_type}: ${r.listing_slug}` : "общий"} ·{" "}
                {r.source === "admin" ? "добавлен вручную" : "с сайта"} ·{" "}
                {r.status === "pending" ? "на проверке" : r.status === "approved" ? "одобрен" : "отклонён"}
              </span>
            </div>
            <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm text-ink/80">{r.body}</p>
            {(r.photos as ReviewPhoto[]).length > 0 && (
              <div className="mt-2 flex gap-2">
                {(r.photos as ReviewPhoto[]).map((p) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={p.thumb} src={reviewPhotoUrl(p.thumb)} alt="" width={48} height={48} loading="lazy" decoding="async" className="h-12 w-12 rounded object-cover" />
                ))}
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
              <Link href={`/admin/reviews/${r.id}`} className="text-turquoise hover:text-indigo">
                Открыть и править
              </Link>
              {r.status !== "approved" && (
                <form action={setReviewStatus}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="status" value="approved" />
                  <input type="hidden" name="back" value={back} />
                  <button className="text-green-800 hover:underline">Одобрить</button>
                </form>
              )}
              {r.status === "approved" && (
                <form action={setReviewStatus}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="status" value="pending" />
                  <input type="hidden" name="back" value={back} />
                  <button className="text-clay hover:underline">Снять с публикации</button>
                </form>
              )}
              {r.status !== "rejected" && (
                <form action={setReviewStatus}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="status" value="rejected" />
                  <input type="hidden" name="back" value={back} />
                  <button className="text-ink/70 hover:underline">Отклонить</button>
                </form>
              )}
              <form action={deleteReview}>
                <input type="hidden" name="id" value={r.id} />
                <ConfirmSubmitButton
                  confirmMessage={`Удалить отзыв «${r.author_name}» вместе с фото? Это нельзя отменить.`}
                  className="text-red-700 hover:text-red-900"
                >
                  Удалить
                </ConfirmSubmitButton>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
