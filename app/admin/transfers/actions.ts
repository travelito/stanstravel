"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/auth/supabase-server";
import { revalidateTransferPaths } from "@/lib/revalidate";
import type { TransferSection } from "@/lib/data/transfers";

function readSections(value: FormDataEntryValue | null): TransferSection[] {
  if (typeof value !== "string" || !value.trim()) return [];
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) throw new Error("Invalid transfer sections");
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

function transferPayload(formData: FormData) {
  const sectionsRu = readSections(formData.get("sections_ru"));
  const sectionsEn = readSections(formData.get("sections_en"));

  return {
    from_city: String(formData.get("from_city") ?? ""),
    to_city: String(formData.get("to_city") ?? ""),
    transport_type: String(formData.get("transport_type") ?? ""),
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
      sections: {
        ru: sectionsRu,
        en: sectionsEn,
      },
    },
  };
}

export async function createTransfer(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.from("transfers").insert({ slug, ...transferPayload(formData) });

  if (error) {
    redirect(`/admin/transfers/new?error=${encodeURIComponent(error.message)}`);
  }

  await revalidateTransferPaths(slug);
  redirect(`/admin/transfers/${slug}`);
}

export async function updateTransfer(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const supabase = await createClient();
  const { error } = await supabase
    .from("transfers")
    .update({ ...transferPayload(formData), updated_at: new Date().toISOString().slice(0, 10) })
    .eq("slug", slug);

  if (error) {
    redirect(`/admin/transfers/${slug}?error=${encodeURIComponent(error.message)}`);
  }

  await revalidateTransferPaths(slug);
  redirect("/admin/transfers");
}

export async function deleteTransfer(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const supabase = await createClient();
  await supabase.from("transfers").delete().eq("slug", slug);

  await revalidateTransferPaths(slug);
  redirect("/admin/transfers");
}
