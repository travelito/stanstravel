"use client";

import { useEffect, useState } from "react";
import { reloadOnce } from "@/lib/auto-reload";

// Last resort, instead of the bare "Application error" screen: reload once by
// itself, and if that does not help, offer a button. It replaces the whole
// layout, so it brings its own <html> and inline styles.
const texts = {
  ru: { title: "Страница обновилась", text: "Нажмите кнопку, чтобы загрузить её заново.", retry: "Обновить страницу" },
  en: { title: "This page was updated", text: "Tap the button to load it again.", retry: "Reload page" },
};

export default function GlobalError({ error }: { error: Error }) {
  const [locale, setLocale] = useState<"ru" | "en">("ru");

  useEffect(() => {
    console.error(error);
    if (window.location.pathname.startsWith("/en")) setLocale("en");
    reloadOnce();
  }, [error]);

  const copy = texts[locale];

  return (
    <html lang={locale}>
      <body style={{ margin: 0, background: "#f1ede4", color: "#1f1b16", fontFamily: "system-ui, sans-serif" }}>
        <div style={{ maxWidth: 420, margin: "0 auto", padding: "30vh 24px 0", textAlign: "center" }}>
          <h1 style={{ fontSize: 24, margin: "0 0 12px" }}>{copy.title}</h1>
          <p style={{ margin: "0 0 24px", lineHeight: 1.6 }}>{copy.text}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{ border: 0, borderRadius: 8, padding: "12px 24px", background: "#1f6f6a", color: "#fff", fontSize: 16, fontWeight: 600 }}
          >
            {copy.retry}
          </button>
        </div>
      </body>
    </html>
  );
}
