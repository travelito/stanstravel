import { getReviewTargets } from "@/lib/review-targets";
import { createReview } from "@/app/admin/reviews/actions";
import { ReviewFields } from "@/components/admin/ReviewFields";

export const dynamic = "force-dynamic";

export default async function NewReviewPage({ searchParams }: { searchParams: { error?: string } }) {
  const targets = await getReviewTargets();
  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="mb-2 font-display text-2xl">Добавить отзыв вручную</h1>
      <p className="mb-8 text-sm text-ink/70">
        Только настоящие отзывы реальных клиентов (например, присланные в WhatsApp или Telegram) и только с их согласием
        на публикацию. Выдумывать отзывы нельзя. Фото можно добавить после сохранения. Новый отзыв сначала попадает в
        «На проверке».
      </p>
      {searchParams.error && <p className="mb-4 text-sm text-red-700">Ошибка: {searchParams.error}</p>}
      <form action={createReview} className="flex flex-col gap-5">
        <ReviewFields targets={targets} />
        <label className="flex flex-col gap-1 text-sm">
          Контакт автора (не публикуется)
          <input name="contact" maxLength={120} className="border border-ink/20 rounded-md px-3 py-2 bg-white w-full" />
        </label>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="consent" className="mt-1 h-4 w-4" />
          Автор согласился на публикацию своего имени, текста и фото
        </label>
        <button className="self-start rounded-md bg-indigo px-5 py-2.5 text-plaster hover:bg-turquoise">Создать</button>
      </form>
    </div>
  );
}
