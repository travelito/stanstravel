"use client";

import { useState } from "react";
import type { Locale } from "@/lib/locales";
import type { TrainTicketSection } from "@/lib/data/train-tickets";

const inputClass = "border border-ink/20 rounded-md px-3 py-2 bg-white w-full";
const labelClass = "flex flex-col gap-1 text-sm";
const localeLabels: Record<Locale, string> = { ru: "Русский", en: "English" };

export function TrainTicketSeoFields({
  initialSections,
}: {
  initialSections: Partial<Record<Locale, TrainTicketSection[]>>;
}) {
  const [locale, setLocale] = useState<Locale>("ru");
  const [sections, setSections] = useState<Record<Locale, TrainTicketSection[]>>({
    ru: initialSections.ru ?? [],
    en: initialSections.en ?? [],
  });

  function updateSection(index: number, patch: Partial<TrainTicketSection>) {
    setSections((current) => ({
      ...current,
      [locale]: current[locale].map((section, i) => i === index ? { ...section, ...patch } : section),
    }));
  }

  function addSection() {
    setSections((current) => ({
      ...current,
      [locale]: [...current[locale], { heading: "", body: "", subheading: "", subbody: "" }],
    }));
  }

  function removeSection(index: number) {
    setSections((current) => ({
      ...current,
      [locale]: current[locale].filter((_, i) => i !== index),
    }));
  }

  return (
    <div className="flex flex-col gap-5 border border-ink/10 rounded-lg p-4">
      <input type="hidden" name="sections_ru" value={JSON.stringify(sections.ru)} />
      <input type="hidden" name="sections_en" value={JSON.stringify(sections.en)} />
      <div>
        <h3 className="font-medium">Структура SEO-текста</h3>
        <p className="text-sm text-ink/60 mt-1">Заголовок раздела станет H2, дополнительный подзаголовок — H3. Текст можно редактировать отдельно на русском и английском.</p>
      </div>
      <div className="flex gap-2">
        {(["ru", "en"] as Locale[]).map((item) => (
          <button key={item} type="button" onClick={() => setLocale(item)}
            className={`px-4 py-2 rounded-md text-sm border transition-colors ${locale === item ? "bg-indigo text-white border-indigo" : "border-ink/20 hover:border-turquoise"}`}>
            {localeLabels[item]} <span className="ml-2 opacity-70">({sections[item].length})</span>
          </button>
        ))}
      </div>
      {sections[locale].length === 0 && <p className="text-sm text-ink/60">Разделов пока нет. Добавьте первый H2.</p>}
      {sections[locale].map((section, index) => (
        <div key={index} className="flex flex-col gap-3 rounded-md bg-plaster/60 p-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Раздел {index + 1} · H2</p>
            <button type="button" onClick={() => removeSection(index)} className="text-sm text-red-700 hover:text-red-900">Удалить раздел</button>
          </div>
          <label className={labelClass}>Заголовок H2
            <input className={inputClass} value={section.heading} maxLength={120} onChange={(e) => updateSection(index, { heading: e.target.value })} />
          </label>
          <label className={labelClass}>Текст раздела
            <textarea className={inputClass} rows={4} value={section.body} onChange={(e) => updateSection(index, { body: e.target.value })} />
          </label>
          <label className={labelClass}>Подзаголовок H3 (необязательно)
            <input className={inputClass} value={section.subheading ?? ""} maxLength={120} onChange={(e) => updateSection(index, { subheading: e.target.value })} />
          </label>
          <label className={labelClass}>Текст под H3 (необязательно)
            <textarea className={inputClass} rows={3} value={section.subbody ?? ""} onChange={(e) => updateSection(index, { subbody: e.target.value })} />
          </label>
        </div>
      ))}
      <button type="button" onClick={addSection} className="self-start border border-turquoise text-turquoise rounded-md px-4 py-2 text-sm hover:bg-turquoise/5">+ Добавить раздел H2</button>
    </div>
  );
}
