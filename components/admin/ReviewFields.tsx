import type { ReviewTarget } from "@/lib/review-targets";

const inputClass = "border border-ink/20 rounded-md px-3 py-2 bg-white w-full";
const labelClass = "flex flex-col gap-1 text-sm";

export type AdminReview = {
  id: string;
  status: "pending" | "approved" | "rejected";
  source: "site" | "admin";
  created_at: string;
  listing_type: string | null;
  listing_slug: string | null;
  author_name: string;
  author_country: string | null;
  trip_month: string | null;
  rating: number;
  body: string;
  locale: "ru" | "en";
  photos: { thumb: string; full: string }[];
  contact: string | null;
  owner_reply: string | null;
  admin_note: string | null;
};

const GROUPS = [
  ["tour", "Туры"],
  ["excursion", "Экскурсии"],
  ["transfer", "Трансферы"],
  ["train_ticket", "Жд-билеты"],
] as const;

export function ReviewFields({ review, targets }: { review?: AdminReview; targets: ReviewTarget[] }) {
  const current = review?.listing_type ? `${review.listing_type}:${review.listing_slug}` : "";
  return (
    <>
      <label className={labelClass}>
        О чём отзыв
        <select name="target" defaultValue={current} className={inputClass}>
          <option value="">О StansTravel в целом</option>
          {GROUPS.map(([type, label]) => (
            <optgroup key={type} label={label}>
              {targets
                .filter((x) => x.type === type)
                .map((x) => (
                  <option key={x.slug} value={`${x.type}:${x.slug}`}>
                    {x.title.ru}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-4">
        <label className={labelClass}>
          Имя
          <input name="author_name" required minLength={2} maxLength={60} defaultValue={review?.author_name} className={inputClass} />
        </label>
        <label className={labelClass}>
          Страна
          <input name="author_country" maxLength={60} defaultValue={review?.author_country ?? ""} className={inputClass} />
        </label>
      </div>
      <div className="grid grid-cols-3 gap-4">
        <label className={labelClass}>
          Оценка
          <select name="rating" defaultValue={review?.rating ?? 5} className={inputClass}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Месяц поездки
          <input type="month" name="trip_month" defaultValue={review?.trip_month?.slice(0, 7) ?? ""} className={inputClass} />
        </label>
        <label className={labelClass}>
          Язык отзыва
          <select name="locale" defaultValue={review?.locale ?? "ru"} className={inputClass}>
            <option value="ru">Русский</option>
            <option value="en">English</option>
          </select>
        </label>
      </div>
      <label className={labelClass}>
        Текст отзыва
        <textarea name="body" required minLength={10} maxLength={2000} rows={7} defaultValue={review?.body} className={inputClass} />
      </label>
      <label className={labelClass}>
        Публичный ответ StansTravel (показывается под отзывом)
        <textarea name="owner_reply" maxLength={2000} rows={3} defaultValue={review?.owner_reply ?? ""} className={inputClass} />
      </label>
      <label className={labelClass}>
        Заметка для себя (не публикуется, например причина отклонения)
        <textarea name="admin_note" maxLength={1000} rows={2} defaultValue={review?.admin_note ?? ""} className={inputClass} />
      </label>
    </>
  );
}
