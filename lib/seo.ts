import type { Metadata } from "next";
import { locales, type Locale } from "@/lib/locales";

// Cuts text at a word boundary so it fits `max` characters, adding "…".
// Text that already fits is returned unchanged (only whitespace is tidied).
function shorten(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  const base = lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut;
  return `${base.replace(/[\s,.;:—–-]+$/, "")}…`;
}

// Meta description for search results: Google shows roughly 155 characters.
export function seoDescription(text: string, max = 155): string {
  return shorten(text, max);
}

// Page title for search results (~65 characters). If "Title — Brand" is too
// long, the brand is dropped first, then the title itself is shortened.
export function seoTitle(title: string, siteName: string, max = 65): string {
  const full = `${title} — ${siteName}`;
  return full.length <= max ? full : shorten(title, max);
}

// Next.js does not merge `alternates` between a layout and a page — whichever
// segment sets it last wins outright. Since every page sets its own
// `alternates.canonical`, that silently wiped the hreflang tags the root
// locale layout used to provide. Building both canonical and hreflang here,
// per page, keeps them from ever going missing again.
export function localizedAlternates(suffix: string, currentLocale: Locale): Metadata["alternates"] {
  const languages: Record<string, string> = {};
  for (const locale of locales) {
    languages[locale] = `/${locale}${suffix}`;
  }
  return {
    canonical: `/${currentLocale}${suffix}`,
    languages: { ...languages, "x-default": `/ru${suffix}` },
  };
}
