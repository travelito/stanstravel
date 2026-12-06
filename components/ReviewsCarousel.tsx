"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";

// Page numbers to show: all of them when there are few, otherwise the first,
// the last and the ones around the current page, with "…" in the gaps.
function pageList(total: number, current: number): (number | "gap")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i);
  const keep = new Set([0, total - 1, current - 1, current, current + 1]);
  const sorted = [...keep].filter((p) => p >= 0 && p < total).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

// Horizontal row of review cards (3 on desktop, 2 on tablet, 1 on phone) that
// scrolls sideways: swipe, arrows and page numbers. The cards themselves are
// rendered on the server and passed in as children.
export function ReviewsCarousel({ locale, children }: { locale: Locale; children: ReactNode }) {
  const items = Children.toArray(children);
  const trackRef = useRef<HTMLUListElement>(null);
  const [perPage, setPerPage] = useState(1);
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(items.length / perPage));

  // Card step (card width + gap) and how many cards fit at once.
  const metrics = useCallback(() => {
    const el = trackRef.current;
    const first = el?.children[0] as HTMLElement | undefined;
    if (!el || !first) return null;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const step = first.offsetWidth + gap;
    const per = Math.max(1, Math.round((el.clientWidth + gap) / step));
    const maxScroll = el.scrollWidth - el.clientWidth;
    return { el, step, per, maxScroll };
  }, []);

  const sync = useCallback(() => {
    const m = metrics();
    if (!m) return;
    setPerPage(m.per);
    const total = Math.max(1, Math.ceil(items.length / m.per));
    // At the very end the last (possibly shorter) page counts as current.
    const atEnd = m.maxScroll > 0 && m.el.scrollLeft >= m.maxScroll - 2;
    const raw = atEnd ? total - 1 : Math.round(m.el.scrollLeft / (m.step * m.per));
    setPage(Math.min(Math.max(raw, 0), total - 1));
  }, [metrics, items.length]);

  useEffect(() => {
    sync();
    const el = trackRef.current;
    if (!el) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(sync);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sync]);

  const goTo = (target: number) => {
    const m = metrics();
    if (!m) return;
    const clamped = Math.min(Math.max(target, 0), pages - 1);
    m.el.scrollTo({ left: Math.min(clamped * m.per * m.step, m.maxScroll), behavior: "smooth" });
  };

  return (
    <div>
      <ul
        ref={trackRef}
        tabIndex={0}
        aria-label={t(locale, "reviewsCarouselLabel")}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2 motion-reduce:scroll-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item, i) => (
          <li
            key={i}
            className="shrink-0 basis-full snap-start sm:basis-[calc((100%-1rem)/2)] lg:basis-[calc((100%-2rem)/3)]"
          >
            {item}
          </li>
        ))}
      </ul>

      {pages > 1 && (
        <nav aria-label={t(locale, "reviewsPageLabel")} className="mt-4 flex items-center justify-center gap-1 font-mono text-sm">
          <button
            type="button"
            onClick={() => goTo(page - 1)}
            disabled={page === 0}
            aria-label={t(locale, "reviewsPrev")}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-ink/20 hover:border-turquoise disabled:opacity-30"
          >
            <ChevronLeft size={18} aria-hidden />
          </button>
          {pageList(pages, page).map((p, i) =>
            p === "gap" ? (
              <span key={`gap-${i}`} className="px-1 text-ink/50" aria-hidden>
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => goTo(p)}
                aria-label={`${t(locale, "reviewsPageLabel")} ${p + 1}`}
                aria-current={p === page ? "page" : undefined}
                className={`h-8 min-w-8 rounded-md border px-1.5 ${
                  p === page
                    ? "border-indigo bg-indigo text-plaster"
                    : "border-ink/20 hover:border-turquoise"
                }`}
              >
                {p + 1}
              </button>
            )
          )}
          <button
            type="button"
            onClick={() => goTo(page + 1)}
            disabled={page === pages - 1}
            aria-label={t(locale, "reviewsNext")}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-ink/20 hover:border-turquoise disabled:opacity-30"
          >
            <ChevronRight size={18} aria-hidden />
          </button>
        </nav>
      )}
    </div>
  );
}
