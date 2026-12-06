import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/auth/supabase-server";
import { getReviewTargets } from "@/lib/review-targets";
import { updateReview, setReviewStatus, deleteReview } from "@/app/admin/reviews/actions";
import { ReviewFields, type AdminReview } from "@/components/admin/ReviewFields";
import { ReviewPhotoManager } from "@/components/admin/ReviewPhotoManager";
import { ConfirmSubmitButton } from "@/components/admin/ConfirmSubmitButton";

export const dynamic = "force-dynamic";

const STATUS_LABEL = { pending: "На проверке", approved: "Одобрен (виден на сайте)", rejected: "Отклонён" };

export default async function EditReviewPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { error?: string; saved?: string };
}) {
  const supabase = await createClient();
  const { data } = await supabase.from("reviews").select("*").eq("id", params.id).maybeSingle();
  if (!data) notFound();
  const review = data as AdminReview;
  const targets = await getReviewTargets();
  const back = `/admin/reviews/${review.id}`;
  // Date shown on the site: the chosen one, else the day it was sent.
  const shownDate = (review.published_at ?? review.created_at).slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);
  const dateInput = (
    <label className="flex flex-col gap-1 text-sm">
      Дата отзыва на сайте
      <input
        type="date"
        name="published_date"
        defaultValue={shownDate}
        max={today}
        className="rounded-md border border-ink/20 bg-white px-3 py-2"
      />
    </label>
  );

  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <p className="mb-2 text-sm">
        <Link href="/admin/reviews" className="text-turquoise hover:text-indigo">
          ← Все отзывы
        </Link>
      </p>
      <h1 className="font-display text-2xl">Отзыв: {review.author_name}</h1>
      <p className="mt-2 font-mono text-xs text-ink/60">
        {STATUS_LABEL[review.status]} · {review.source === "admin" ? "добавлен вручную" : "с сайта"} ·{" "}
        {new Date(review.created_at).toLocaleString("ru-RU")}
      </p>

      <div className="my-6 flex flex-wrap items-center gap-4 text-sm">
        {review.status !== "approved" && (
          <form action={setReviewStatus} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="id" value={review.id} />
            <input type="hidden" name="status" value="approved" />
            <input type="hidden" name="back" value={back} />
            {dateInput}
            <button className="rounded-md bg-green-700 px-4 py-2 text-white hover:bg-green-800">Одобрить и опубликовать</button>
          </form>
        )}
        {review.status === "approved" && (
          <form action={setReviewStatus}>
            <input type="hidden" name="id" value={review.id} />
            <input type="hidden" name="status" value="pending" />
            <input type="hidden" name="back" value={back} />
            <button className="rounded-md border border-clay px-4 py-2 text-clay hover:bg-clay/10">Снять с публикации</button>
          </form>
        )}
        {review.status !== "rejected" && (
          <form action={setReviewStatus}>
            <input type="hidden" name="id" value={review.id} />
            <input type="hidden" name="status" value="rejected" />
            <input type="hidden" name="back" value={back} />
            <button className="rounded-md border border-ink/30 px-4 py-2 hover:bg-ink/5">Отклонить</button>
          </form>
        )}
        <form action={deleteReview} className="ml-auto">
          <input type="hidden" name="id" value={review.id} />
          <ConfirmSubmitButton
            confirmMessage="Удалить отзыв вместе с фото? Это нельзя отменить."
            className="text-red-700 hover:text-red-900"
          >
            Удалить
          </ConfirmSubmitButton>
        </form>
      </div>

      {searchParams.saved && <p className="mb-4 text-sm text-green-800">Сохранено.</p>}
      {searchParams.error && <p className="mb-4 text-sm text-red-700">Ошибка: {searchParams.error}</p>}

      <form action={updateReview} className="flex flex-col gap-5">
        <input type="hidden" name="id" value={review.id} />
        <ReviewFields review={review} targets={targets} />
        {review.status === "approved" && dateInput}
        <button className="self-start rounded-md bg-indigo px-5 py-2.5 text-plaster hover:bg-turquoise">Сохранить</button>
      </form>

      <h2 className="mb-3 mt-10 font-display text-lg">Фото (до 5)</h2>
      <ReviewPhotoManager reviewId={review.id} initial={review.photos ?? []} />
    </div>
  );
}
