import type { Locale } from "@/lib/locales";

// Languages whose speakers usually read Russian. Anyone whose first language is
// one of these gets the Russian site; everyone else with a language set gets English.
const RUSSIAN_READING = new Set(["ru", "be", "kk", "ky", "uz", "tg", "tk"]);

// Picks the site language for a visitor who opened the bare domain, from the
// browser's Accept-Language header (e.g. "en-US,en;q=0.9,ru;q=0.8").
//
// No header at all (search engine robots, many AI crawlers, curl) gives "ru":
// that is the site's x-default, so robots always see the same page.
export function pickLocale(acceptLanguage: string | null): Locale {
  if (!acceptLanguage) return "ru";

  const languages = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const quality = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return {
        base: tag.trim().toLowerCase().split("-")[0],
        q: quality ? Number(quality.slice(2)) : 1,
      };
    })
    .filter((l) => l.base && l.base !== "*" && l.q > 0)
    // Array.sort is stable, so equal weights keep the order of the header.
    .sort((a, b) => b.q - a.q);

  if (languages.length === 0) return "ru";
  return RUSSIAN_READING.has(languages[0].base) ? "ru" : "en";
}
