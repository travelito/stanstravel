"use client";

import { useParams } from "next/navigation";
import { useEffect } from "react";
import { isOutdatedPageError, reloadOnce } from "@/lib/auto-reload";

// Shown instead of a page that failed to load (for example, the database did
// not answer). Texts are kept here so the dictionary stays out of the browser.
const texts = {
  ru: {
    title: "Что-то пошло не так",
    text: "Не удалось загрузить страницу. Попробуйте ещё раз через минуту.",
    retry: "Повторить",
  },
  en: {
    title: "Something went wrong",
    text: "The page could not be loaded. Please try again in a minute.",
    retry: "Try again",
  },
};

export default function LocaleError({ error }: { error: Error }) {
  const { locale } = useParams();

  useEffect(() => {
    if (isOutdatedPageError(error)) reloadOnce();
  }, [error]);

  const copy = locale === "en" ? texts.en : texts.ru;

  return (
    <div className="mx-auto max-w-3xl px-6 py-24 text-center">
      <h1 className="font-display text-3xl mb-3">{copy.title}</h1>
      <p className="text-ink/70 mb-6">{copy.text}</p>
      <button type="button" onClick={() => window.location.reload()} className="text-turquoise hover:text-indigo font-mono text-sm">
        {copy.retry}
      </button>
    </div>
  );
}
