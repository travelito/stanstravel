// Schema.org (JSON-LD) builders. Only facts that are visible on the site or
// stored in the database are used here: no prices, ratings or reviews.
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { phone, telegramUsername } from "@/lib/contact";

export const siteUrl = "https://www.stanstravel.com";
const orgId = `${siteUrl}/#organization`;
const websiteId = `${siteUrl}/#website`;

const langTag: Record<Locale, string> = { ru: "ru", en: "en" };

export function pageUrl(locale: Locale, path = ""): string {
  return `${siteUrl}/${locale}${path}`;
}

export function organizationNode(locale: Locale) {
  return {
    "@type": "TravelAgency",
    "@id": orgId,
    name: t(locale, "siteName"),
    url: siteUrl,
    description: t(locale, "heroSubtitle"),
    telephone: phone,
    sameAs: [`https://t.me/${telegramUsername}`],
    areaServed: { "@type": "Country", name: "Uzbekistan" },
    knowsLanguage: ["ru", "en"],
  };
}

export function websiteNode(locale: Locale) {
  return {
    "@type": "WebSite",
    "@id": websiteId,
    url: siteUrl,
    name: t(locale, "siteName"),
    inLanguage: langTag[locale],
    publisher: { "@id": orgId },
  };
}

export type Crumb = { name: string; url: string };

export function breadcrumbNode(crumbs: Crumb[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: c.url,
    })),
  };
}

type TripInput = {
  locale: Locale;
  path: string; // e.g. /tours/slug
  name: string;
  description: string;
  images?: string[];
  highlights?: string[];
};

// Used for tours and excursions (both are guided trips).
export function tripNode({ locale, path, name, description, images, highlights }: TripInput) {
  const url = pageUrl(locale, path);
  return {
    "@type": "TouristTrip",
    "@id": `${url}#trip`,
    name,
    description,
    url,
    inLanguage: langTag[locale],
    touristType: "Sightseeing",
    ...(images && images.length > 0 ? { image: images.slice(0, 5) } : {}),
    ...(highlights && highlights.length > 0
      ? { itinerary: { "@type": "ItemList", itemListElement: highlights.map((h, i) => ({ "@type": "ListItem", position: i + 1, name: h })) } }
      : {}),
    provider: { "@id": orgId },
  };
}

export function transferNode(input: {
  locale: Locale;
  path: string;
  name: string;
  description: string;
  image?: string;
  fromCity: string;
  toCity: string;
}) {
  const url = pageUrl(input.locale, input.path);
  return {
    "@type": "Service",
    "@id": `${url}#service`,
    serviceType: "Transfer",
    name: input.name,
    description: input.description,
    url,
    inLanguage: langTag[input.locale],
    ...(input.image ? { image: input.image } : {}),
    areaServed: [
      { "@type": "City", name: input.fromCity },
      { "@type": "City", name: input.toCity },
    ],
    provider: { "@id": orgId },
  };
}

export function trainTripNode(input: {
  locale: Locale;
  path: string;
  name: string;
  description: string;
  train: string;
  fromCity: string;
  toCity: string;
}) {
  const url = pageUrl(input.locale, input.path);
  return {
    "@type": "TrainTrip",
    "@id": `${url}#train`,
    name: input.name,
    description: input.description,
    url,
    trainName: input.train,
    departureStation: { "@type": "TrainStation", name: input.fromCity },
    arrivalStation: { "@type": "TrainStation", name: input.toCity },
    provider: { "@id": orgId },
  };
}

// A list page (tours, excursions, ...) or the "about" page. `items` are the
// listings shown on the page, so the markup matches what visitors see.
export function pageNode(input: {
  locale: Locale;
  path: string;
  type: "CollectionPage" | "AboutPage";
  name: string;
  description: string;
  items?: { name: string; path: string }[];
}) {
  const url = pageUrl(input.locale, input.path);
  return {
    "@type": input.type,
    "@id": `${url}#webpage`,
    url,
    name: input.name,
    description: input.description,
    inLanguage: langTag[input.locale],
    isPartOf: { "@id": websiteId },
    ...(input.type === "AboutPage" ? { about: { "@id": orgId } } : {}),
    ...(input.items && input.items.length > 0
      ? {
          mainEntity: {
            "@type": "ItemList",
            itemListElement: input.items.map((item, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: item.name,
              url: pageUrl(input.locale, item.path),
            })),
          },
        }
      : {}),
  };
}

// FAQ structured data mirrors the questions and answers rendered on the page.
export function faqPageNode(input: {
  locale: Locale;
  path: string;
  items: { question: string; answer: string }[];
}) {
  const url = pageUrl(input.locale, input.path);
  return {
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    url,
    inLanguage: langTag[input.locale],
    mainEntity: input.items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

// Wraps nodes into a single JSON-LD document.
export function graph(...nodes: object[]) {
  return { "@context": "https://schema.org", "@graph": nodes };
}
