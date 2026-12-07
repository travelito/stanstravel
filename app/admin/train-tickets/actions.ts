"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/auth/supabase-server";
import { revalidateTrainTicketPaths } from "@/lib/revalidate";
import type { TrainTicketSection } from "@/lib/data/train-tickets";

function readSections(value: FormDataEntryValue | null): TrainTicketSection[] {
  if (typeof value !== "string" || !value.trim()) return [];
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) throw new Error("Invalid train ticket sections");
  return parsed
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => ({
      heading: String(item.heading ?? "").trim(),
      body: String(item.body ?? "").trim(),
      subheading: String(item.subheading ?? "").trim(),
      subbody: String(item.subbody ?? "").trim(),
    }))
    .filter((section) => section.heading && section.body);
}

function trainTicketPayload(formData: FormData) {
  const sectionsRu = readSections(formData.get("sections_ru"));
  const sectionsEn = readSections(formData.get("sections_en"));
  return {
    from_city: String(formData.get("from_city") ?? ""),
    to_city: String(formData.get("to_city") ?? ""),
    train: String(formData.get("train") ?? ""),
    price_usd: Number(formData.get("price_usd")),
    duration_hours: Number(formData.get("duration_hours")),
    title: {
      ru: String(formData.get("title_ru") ?? ""),
      en: String(formData.get("title_en") ?? ""),
      seoTitle: {
        ru: String(formData.get("seo_title_ru") ?? "").trim(),
        en: String(formData.get("seo_title_en") ?? "").trim(),
      },
    },
    summary: {
      ru: String(formData.get("summary_ru") ?? ""),
      en: String(formData.get("summary_en") ?? ""),
      seoDescription: {
        ru: String(formData.get("seo_description_ru") ?? "").trim(),
        en: String(formData.get("seo_description_en") ?? "").trim(),
      },
      sections: { ru: sectionsRu, en: sectionsEn },
    },
  };
}

export async function createTrainTicket(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.from("train_tickets").insert({ slug, ...trainTicketPayload(formData) });
  if (error) redirect(`/admin/train-tickets/new?error=${encodeURIComponent(error.message)}`);
  await revalidateTrainTicketPaths(slug);
  redirect(`/admin/train-tickets/${slug}`);
}

export async function updateTrainTicket(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.from("train_tickets")
    .update({ ...trainTicketPayload(formData), updated_at: new Date().toISOString().slice(0, 10) })
    .eq("slug", slug);
  if (error) redirect(`/admin/train-tickets/${slug}?error=${encodeURIComponent(error.message)}`);
  await revalidateTrainTicketPaths(slug);
  redirect("/admin/train-tickets");
}

export async function deleteTrainTicket(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const supabase = await createClient();
  await supabase.from("train_tickets").delete().eq("slug", slug);
  await revalidateTrainTicketPaths(slug);
  redirect("/admin/train-tickets");
}
