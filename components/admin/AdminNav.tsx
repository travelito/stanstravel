"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Главная", exact: true },
  { href: "/admin/tours", label: "Туры" },
  { href: "/admin/excursions", label: "Экскурсии" },
  { href: "/admin/transfers", label: "Трансферы" },
  { href: "/admin/train-tickets", label: "Жд-билеты" },
  { href: "/admin/reviews", label: "Отзывы", badge: true },
  { href: "/admin/tools/photo-migration", label: "Фото" },
];

// Menu shown on every admin page after login. The current section is
// highlighted; "Отзывы" shows how many reviews wait for approval.
export function AdminNav({ pendingReviews }: { pendingReviews: number }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Разделы админки" className="border-b border-ink/10">
      <div className="mx-auto flex max-w-5xl items-center gap-1 overflow-x-auto px-6 font-mono text-sm">
        {ITEMS.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`whitespace-nowrap border-b-2 px-3 py-3 transition-colors ${
                active
                  ? "border-turquoise text-ink"
                  : "border-transparent text-ink/60 hover:text-turquoise"
              }`}
            >
              {item.label}
              {item.badge && pendingReviews > 0 && (
                <span className="ml-2 rounded-full bg-clay px-2 py-0.5 text-xs text-ink">{pendingReviews}</span>
              )}
            </Link>
          );
        })}
        <a
          href="/ru"
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto whitespace-nowrap px-3 py-3 text-ink/60 hover:text-turquoise"
        >
          Открыть сайт ↗
        </a>
      </div>
    </nav>
  );
}
