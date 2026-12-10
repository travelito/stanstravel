import type { Locale } from "@/lib/locales";
import { CITY_LABELS, cityLabel } from "@/lib/cities";

// Russian needs the genitive after «Из».
const FROM_CITY_RU: Record<string, string> = {
  samarkand: "Самарканда",
  bukhara: "Бухары",
  tashkent: "Ташкента",
  khiva: "Хивы",
};

export function fromHeading(city: string, locale: Locale): string {
  if (locale === "en") return `From ${cityLabel(city, locale)}`;
  return `Из ${FROM_CITY_RU[city] ?? cityLabel(city, locale)}`;
}

type Route = { fromCity: string; toCity: string; title: Record<Locale, string> };

// Transfers and train tickets grouped by departure city. Cities go in a fixed
// order. Inside a city: airport pickups, then routes to the main cities, then
// the other places.
export function groupByDepartureCity<T extends Route>(routes: T[], locale: Locale): [string, T[]][] {
  const order = Object.keys(CITY_LABELS);
  const rank = (city: string) => {
    const index = order.indexOf(city.toLowerCase());
    return index === -1 ? order.length : index;
  };
  const fromAirport = (route: T) => Number(/ airport$/i.test(route.fromCity.trim()));
  const groups = new Map<string, T[]>();
  for (const route of routes) {
    // «Tashkent Airport» belongs to Tashkent.
    const city = route.fromCity.trim().toLowerCase().replace(/ airport$/, "");
    groups.set(city, [...(groups.get(city) ?? []), route]);
  }
  for (const items of Array.from(groups.values())) {
    items.sort(
      (a, b) =>
        fromAirport(b) - fromAirport(a) ||
        rank(a.toCity) - rank(b.toCity) ||
        a.title[locale].localeCompare(b.title[locale], locale)
    );
  }
  return Array.from(groups.entries()).sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b));
}
