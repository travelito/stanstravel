import type { TrainTicket } from "@/lib/data/train-tickets";
import { TrainTicketSeoFields } from "@/components/admin/TrainTicketSeoFields";

const inputClass = "border border-ink/20 rounded-md px-3 py-2 bg-white w-full";
const labelClass = "flex flex-col gap-1 text-sm";

export function TrainTicketForm({
  action,
  ticket,
  error,
}: {
  action: (formData: FormData) => void;
  ticket?: TrainTicket;
  error?: string;
}) {
  const isEdit = Boolean(ticket);

  return (
    <form action={action} className="flex flex-col gap-5 max-w-none">
      <label className={labelClass}>
        Slug (латиница, дефисы; часть URL, не меняется после создания)
        <input type="text" name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={ticket?.slug} readOnly={isEdit}
          className={`${inputClass} ${isEdit ? "bg-plaster text-ink/60" : ""}`} />
      </label>
      <div className="grid grid-cols-2 gap-4">
        <label className={labelClass}>Откуда
          <input type="text" name="from_city" required defaultValue={ticket?.fromCity} className={inputClass} />
        </label>
        <label className={labelClass}>Куда
          <input type="text" name="to_city" required defaultValue={ticket?.toCity} className={inputClass} />
        </label>
      </div>
      <label className={labelClass}>Тип поезда
        <input type="text" name="train" required defaultValue={ticket?.train} className={inputClass} />
      </label>
      <div className="grid grid-cols-2 gap-4">
        <label className={labelClass}>Цена, $ (0 или пусто: не показывать)
          <input type="number" name="price_usd" min={0} step="1" defaultValue={ticket?.priceUsd} className={inputClass} />
        </label>
        <label className={labelClass}>Время в пути, часы (0 или пусто: не показывать)
          <input type="number" name="duration_hours" min={0} step="0.5" defaultValue={ticket?.durationHours} className={inputClass} />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <label className={labelClass}>Заголовок страницы H1 (RU)
          <input type="text" name="title_ru" required defaultValue={ticket?.title.ru} className={inputClass} />
        </label>
        <label className={labelClass}>Заголовок страницы H1 (EN)
          <input type="text" name="title_en" required defaultValue={ticket?.title.en} className={inputClass} />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <label className={labelClass}>Краткое описание (RU)
          <textarea name="summary_ru" required rows={3} defaultValue={ticket?.summary.ru} className={inputClass} />
        </label>
        <label className={labelClass}>Short description (EN)
          <textarea name="summary_en" required rows={3} defaultValue={ticket?.summary.en} className={inputClass} />
        </label>
      </div>
      <div className="border border-ink/10 rounded-lg p-4 flex flex-col gap-4">
        <h3 className="font-medium">SEO для поисковых систем</h3>
        <div className="grid grid-cols-2 gap-4">
          <label className={labelClass}>SEO Title (RU)
            <input name="seo_title_ru" maxLength={70} defaultValue={ticket?.seoTitle.ru ?? ""} className={inputClass} placeholder="Уникальный заголовок до 70 символов" />
          </label>
          <label className={labelClass}>SEO Title (EN)
            <input name="seo_title_en" maxLength={70} defaultValue={ticket?.seoTitle.en ?? ""} className={inputClass} placeholder="Unique title up to 70 characters" />
          </label>
          <label className={labelClass}>Meta Description (RU)
            <textarea name="seo_description_ru" maxLength={170} rows={3} defaultValue={ticket?.seoDescription.ru ?? ""} className={inputClass} />
          </label>
          <label className={labelClass}>Meta Description (EN)
            <textarea name="seo_description_en" maxLength={170} rows={3} defaultValue={ticket?.seoDescription.en ?? ""} className={inputClass} />
          </label>
        </div>
      </div>
      <TrainTicketSeoFields initialSections={ticket?.sections ?? {}} />
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button type="submit" className="mt-2 self-start bg-indigo text-plaster px-5 py-2 rounded-md hover:bg-turquoise transition-colors">
        {isEdit ? "Сохранить" : "Создать"}
      </button>
    </form>
  );
}
