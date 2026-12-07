// Transfer data is stored in Supabase. SEO fields are kept in the existing
// JSONB title/summary objects so the current database schema and legacy rows
// remain compatible while content is migrated route by route.

import type { Locale } from "@/lib/locales";
import { supabase } from "@/lib/supabase";
import { resolvePhotos, type Photo } from "@/lib/storage";

export type TransferSection = {
  heading: string;
  body: string;
  subheading?: string;
  subbody?: string;
};

export type Transfer = {
  slug: string;
  fromCity: string;
  toCity: string;
  transportType: string;
  priceUsd: number;
  durationHours: number;
  updatedAt: string;
  title: Record<Locale, string> & { seoTitle?: Partial<Record<Locale, string>> };
  summary: Record<Locale, string> & {
    seoDescription?: Partial<Record<Locale, string>>;
    sections?: Partial<Record<Locale, TransferSection[]>>;
  };
  seoTitle: Partial<Record<Locale, string>>;
  seoDescription: Partial<Record<Locale, string>>;
  sections: Partial<Record<Locale, TransferSection[]>>;
  photos: Photo[];
};

type TransferRow = {
  slug: string;
  from_city: string;
  to_city: string;
  transport_type: string;
  price_usd: number;
  duration_hours: number;
  updated_at: string;
  title: Record<string, unknown>;
  summary: Record<string, unknown>;
  photos: Photo[];
};

function rowToTransfer(row: TransferRow): Transfer {
  const title = row.title as Transfer["title"];
  const summary = row.summary as Transfer["summary"];

  return {
    slug: row.slug,
    fromCity: row.from_city,
    toCity: row.to_city,
    transportType: row.transport_type,
    priceUsd: row.price_usd,
    durationHours: row.duration_hours,
    updatedAt: row.updated_at,
    title,
    summary,
    seoTitle: title.seoTitle ?? {},
    seoDescription: summary.seoDescription ?? {},
    sections: summary.sections ?? {},
    photos: resolvePhotos(row.photos, null),
  };
}

export async function getAllTransfers(): Promise<Transfer[]> {
  const { data, error } = await supabase
    .from("transfers")
    .select("*")
    .order("from_city", { ascending: true });

  if (error) throw new Error(`getAllTransfers failed: ${error.message}`);
  return (data as TransferRow[]).map(rowToTransfer);
}

export async function getTransferBySlug(slug: string): Promise<Transfer | undefined> {
  const { data, error } = await supabase
    .from("transfers")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw new Error(`getTransferBySlug failed: ${error.message}`);
  if (!data) return undefined;
  return rowToTransfer(data as TransferRow);
}
