import type { Locale } from "@/lib/locales";
import { cityLabel } from "@/lib/cities";

type CityPageText = { title: string; description: string; intro: string };

// Texts of the /excursions/city/<city> pages. Each intro mentions only places
// that appear in this city's excursions.
const CITY_PAGES: Record<string, Record<Locale, CityPageText>> = {
  samarkand: {
    ru: {
      title: "Экскурсии в Самарканде",
      description:
        "Экскурсии в Самарканде и поездки из него: обзорная по главным памятникам, прогулки по старым улочкам, дегустация вина, Шахрисабз, горы.",
      intro:
        "Прогулки по древнему Самарканду и поездки из него: в Шахрисабз, в Ургут, в горы и в Бухару на скоростном поезде.",
    },
    en: {
      title: "Excursions in Samarkand",
      description:
        "Excursions in Samarkand and day trips from the city: main landmarks, old streets, wine tasting, Shahrisabz and the mountains.",
      intro:
        "Walks around ancient Samarkand and trips from the city: to Shahrisabz, Urgut, the mountains, and to Bukhara by high-speed train.",
    },
  },
  bukhara: {
    ru: {
      title: "Экскурсии в Бухаре",
      description:
        "Экскурсии в Бухаре: исторический центр, Ляби-Хауз, крепость Арк, летняя резиденция эмиров и поездки в Самарканд и Хиву.",
      intro:
        "Исторический центр от Ляби-Хауза до крепости Арк, места за его пределами и поездки из Бухары в Самарканд и Хиву.",
    },
    en: {
      title: "Excursions in Bukhara",
      description:
        "Excursions in Bukhara: the historic center, Lyab-i Hauz, the Ark Fortress, the emirs' summer residence, trips to Samarkand and Khiva.",
      intro:
        "The historic center from Lyab-i Hauz to the Ark Fortress, sights beyond it, and trips from Bukhara to Samarkand and Khiva.",
    },
  },
  tashkent: {
    ru: {
      title: "Экскурсии в Ташкенте",
      description:
        "Экскурсии в Ташкенте и поездки из него: обзорная по столице, горы Чимган и Тянь-Шань, Самарканд, Бухара и Хива.",
      intro:
        "Обзорная экскурсия по столице и поездки из Ташкента: в горы, в Самарканд, Бухару и Хиву.",
    },
    en: {
      title: "Excursions in Tashkent",
      description:
        "Excursions in Tashkent and trips from the city: a capital overview tour, the Chimgan and Tien Shan mountains, Samarkand, Bukhara, Khiva.",
      intro:
        "An overview tour of the capital and trips from Tashkent: to the mountains, Samarkand, Bukhara and Khiva.",
    },
  },
  khiva: {
    ru: {
      title: "Экскурсии в Хиве",
      description:
        "Экскурсии в Хиве: Ичан-Кала на рассвете или на закате, летние дворцы, пустыня Каракум и древние крепости Хорезма.",
      intro:
        "Ичан-Кала, летние дворцы Хивы, закат в пустыне Каракум и поездки к древним крепостям Хорезма.",
    },
    en: {
      title: "Excursions in Khiva",
      description:
        "Excursions in Khiva: Ichan-Kala at sunrise or sunset, the summer palaces, the Karakum Desert and the ancient fortresses of Khorezm.",
      intro:
        "Ichan-Kala, Khiva's summer palaces, sunset in the Karakum Desert and trips to the ancient fortresses of Khorezm.",
    },
  },
};

// A city added later in the admin has no hand-written text yet: it still gets
// its own page with a plain title.
export function cityPageText(city: string, locale: Locale): CityPageText {
  const known = CITY_PAGES[city]?.[locale];
  if (known) return known;
  const name = cityLabel(city, locale);
  const title = locale === "ru" ? `Экскурсии: ${name}` : `Excursions in ${name}`;
  return { title, description: title, intro: "" };
}

export function cityPagePath(city: string): string {
  return `/excursions/city/${city}`;
}
