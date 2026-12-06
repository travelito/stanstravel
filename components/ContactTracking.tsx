"use client";

import { useEffect } from "react";

type Tracker = Window & {
  gtag?: (...args: unknown[]) => void;
  ym?: (...args: unknown[]) => void;
};

// Maps a link to a contact method. Only the link type is recorded:
// never the message text, price or any form data.
function contactMethod(href: string): "whatsapp" | "telegram" | "phone" | null {
  if (href.startsWith("https://wa.me/")) return "whatsapp";
  if (href.startsWith("https://t.me/")) return "telegram";
  if (href.startsWith("tel:")) return "phone";
  return null;
}

// One click listener for the whole site: it reports clicks on WhatsApp,
// Telegram and phone links to Google Analytics 4 and Yandex Metrika.
// The links themselves are not changed, so nothing is counted twice.
export function ContactTracking({ metrikaId }: { metrikaId?: string }) {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target as Element | null;
      const link = target?.closest?.("a[href]");
      if (!link) return;
      const method = contactMethod(link.getAttribute("href") ?? "");
      if (!method) return;

      const eventName = `contact_${method}`;
      const win = window as Tracker;
      const pagePath = window.location.pathname;

      if (typeof win.gtag === "function") {
        win.gtag("event", eventName, { method, page_path: pagePath });
      }
      if (metrikaId && typeof win.ym === "function") {
        win.ym(Number(metrikaId), "reachGoal", eventName, { page_path: pagePath });
      }
    }

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [metrikaId]);

  return null;
}
