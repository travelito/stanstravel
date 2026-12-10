import type { MetadataRoute } from "next";
import { locales } from "@/lib/locales";
import { cityPagePath } from "@/lib/city-pages";
import { getAllTours } from "@/lib/data/tours";
import { getAllExcursions } from "@/lib/data/excursions";
import { getAllTransfers } from "@/lib/data/transfers";
import { getAllTrainTickets } from "@/lib/data/train-tickets";

const siteUrl = "https://www.stanstravel.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];
  const allTours = await getAllTours();
  const allExcursions = await getAllExcursions();
  const allTransfers = await getAllTransfers();
  const allTrainTickets = await getAllTrainTickets();

  for (const locale of locales) {
    // Static routes: no lastModified, their real edit date is not tracked.
    entries.push({
      url: `${siteUrl}/${locale}`,
      changeFrequency: "weekly",
    });
    entries.push({
      url: `${siteUrl}/${locale}/tours`,
      changeFrequency: "weekly",
    });
    entries.push({
      url: `${siteUrl}/${locale}/excursions`,
      changeFrequency: "weekly",
    });
    entries.push({
      url: `${siteUrl}/${locale}/transfers`,
      changeFrequency: "weekly",
    });
    entries.push({
      url: `${siteUrl}/${locale}/train-tickets`,
      changeFrequency: "weekly",
    });
    entries.push({
      url: `${siteUrl}/${locale}/reviews`,
      changeFrequency: "weekly",
    });
    entries.push({
      url: `${siteUrl}/${locale}/about`,
      changeFrequency: "monthly",
    });

    for (const tour of allTours) {
      entries.push({
        url: `${siteUrl}/${locale}/tours/${tour.slug}`,
        lastModified: new Date(tour.updatedAt),
        changeFrequency: "monthly",
      });
    }

    for (const city of Array.from(new Set(allExcursions.map((e) => e.city)))) {
      entries.push({
        url: `${siteUrl}/${locale}${cityPagePath(city)}`,
        changeFrequency: "weekly",
      });
    }

    for (const excursion of allExcursions) {
      entries.push({
        url: `${siteUrl}/${locale}/excursions/${excursion.slug}`,
        lastModified: new Date(excursion.updatedAt),
        changeFrequency: "monthly",
      });
    }

    for (const transfer of allTransfers) {
      entries.push({
        url: `${siteUrl}/${locale}/transfers/${transfer.slug}`,
        lastModified: new Date(transfer.updatedAt),
        changeFrequency: "monthly",
      });
    }

    for (const ticket of allTrainTickets) {
      entries.push({
        url: `${siteUrl}/${locale}/train-tickets/${ticket.slug}`,
        lastModified: new Date(ticket.updatedAt),
        changeFrequency: "monthly",
      });
    }
  }

  return entries;
}
