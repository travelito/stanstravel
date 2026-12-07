// Train ticket data is stored in Supabase. SEO fields live in the existing
// JSONB title/summary objects, preserving the current table schema and legacy rows.
import type { Locale } from "@/lib/locales";
import { supabase } from "@/lib/supabase";

export type TrainTicketSection = {
  heading: string;
  body: string;
  subheading?: string;
  subbody?: string;
};

export type TrainTicket = {
  slug: string;
  fromCity: string;
  toCity: string;
  train: string;
  priceUsd: number;
  durationHours: number;
  updatedAt: string;
  title: Record<Locale, string> & { seoTitle?: Partial<Record<Locale, string>> };
  summary: Record<Locale, string> & {
    seoDescription?: Partial<Record<Locale, string>>;
    sections?: Partial<Record<Locale, TrainTicketSection[]>>;
  };
  seoTitle: Partial<Record<Locale, string>>;
  seoDescription: Partial<Record<Locale, string>>;
  sections: Partial<Record<Locale, TrainTicketSection[]>>;
};

type TrainTicketRow = {
  slug: string;
  from_city: string;
  to_city: string;
  train: string;
  price_usd: number;
  duration_hours: number;
  updated_at: string;
  title: Record<string, unknown>;
  summary: Record<string, unknown>;
};

function rowToTrainTicket(row: TrainTicketRow): TrainTicket {
  const title = row.title as TrainTicket["title"];
  const summary = row.summary as TrainTicket["summary"];
  return {
    slug: row.slug,
    fromCity: row.from_city,
    toCity: row.to_city,
    train: row.train,
    priceUsd: row.price_usd,
    durationHours: row.duration_hours,
    updatedAt: row.updated_at,
    title,
    summary,
    seoTitle: title.seoTitle ?? {},
    seoDescription: summary.seoDescription ?? {},
    sections: summary.sections ?? {},
  };
}

export async function getAllTrainTickets(): Promise<TrainTicket[]> {
  const { data, error } = await supabase.from("train_tickets").select("*").order("from_city", { ascending: true });
  if (error) throw new Error(`getAllTrainTickets failed: ${error.message}`);
  return (data as TrainTicketRow[]).map(rowToTrainTicket);
}

export async function getTrainTicketBySlug(slug: string): Promise<TrainTicket | undefined> {
  const { data, error } = await supabase.from("train_tickets").select("*").eq("slug", slug).maybeSingle();
  if (error) throw new Error(`getTrainTicketBySlug failed: ${error.message}`);
  if (!data) return undefined;
  return rowToTrainTicket(data as TrainTicketRow);
}
