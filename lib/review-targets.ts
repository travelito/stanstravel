// The list of things a review can be about (tours, excursions, transfers,
// train tickets), for the review form and the admin.
import { getAllTours } from "@/lib/data/tours";
import { getAllExcursions } from "@/lib/data/excursions";
import { getAllTransfers } from "@/lib/data/transfers";
import { getAllTrainTickets } from "@/lib/data/train-tickets";
import type { ReviewListingType } from "@/lib/reviews";

export type ReviewTarget = {
  type: ReviewListingType;
  slug: string;
  title: { ru: string; en: string };
};

export async function getReviewTargets(): Promise<ReviewTarget[]> {
  const [tours, excursions, transfers, tickets] = await Promise.all([
    getAllTours(),
    getAllExcursions(),
    getAllTransfers(),
    getAllTrainTickets(),
  ]);
  const map = <T extends { slug: string; title: { ru: string; en: string } }>(
    type: ReviewListingType,
    list: T[]
  ): ReviewTarget[] => list.map((x) => ({ type, slug: x.slug, title: { ru: x.title.ru, en: x.title.en } }));
  return [
    ...map("tour", tours),
    ...map("excursion", excursions),
    ...map("transfer", transfers),
    ...map("train_ticket", tickets),
  ];
}
