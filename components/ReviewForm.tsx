"use client";

import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Star } from "lucide-react";
import type { Locale } from "@/lib/locales";
import { t } from "@/lib/dictionary";
import { REVIEW_BUCKET, isListingType, type ReviewPhoto } from "@/lib/reviews";
import type { ReviewTarget } from "@/lib/review-targets";
import { ReviewPhotoPicker, type PickedPhoto } from "@/components/ReviewPhotoPicker";

const inputClass = "w-full rounded-md border border-ink/20 bg-white px-3 py-2";
const labelClass = "flex flex-col gap-1 text-sm";
const LINK_RE = /(https?:\/\/|www\.)/i;
const TYPE_GROUP_KEY = {
  tour: "navTours",
  excursion: "navExcursions",
  transfer: "navTransfers",
  train_ticket: "navTrainTickets",
} as const;

export function ReviewForm({ locale, targets }: { locale: Locale; targets: ReviewTarget[] }) {
  const params = useSearchParams();
  const qType = params.get("type") ?? "";
  const qSlug = params.get("slug") ?? "";
  const initialTarget = isListingType(qType) && targets.some((x) => x.type === qType && x.slug === qSlug)
    ? `${qType}:${qSlug}`
    : "";

  const [rating, setRating] = useState(0);
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const openedAt = useRef(Date.now());

  if (done) {
    return (
      <div className="rounded-lg border border-turquoise/40 bg-white/60 p-6">
        <h2 className="font-display text-xl">{t(locale, "reviewThanksTitle")}</h2>
        <p className="mt-2 text-ink/80">{t(locale, "reviewThanksBody")}</p>
      </div>
    );
  }

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") ?? "").trim();
    const body = String(fd.get("body") ?? "").trim();
    const consent = fd.get("consent") === "on";

    if (name.length < 2) return setError(t(locale, "reviewErrName"));
    if (rating < 1) return setError(t(locale, "reviewErrRating"));
    if (body.length < 10) return setError(t(locale, "reviewErrBody"));
    if (LINK_RE.test(body) || LINK_RE.test(name)) return setError(t(locale, "reviewErrLinks"));
    if (!consent) return setError(t(locale, "reviewErrConsent"));
    if (busy) return setError(t(locale, "reviewErrBusy"));

    // Bots: a filled hidden field or an instant submit. Pretend it worked.
    if (String(fd.get("website") ?? "") !== "" || Date.now() - openedAt.current < 4000) {
      setDone(true);
      return;
    }

    setSending(true);
    try {
      // Loaded on submit so the Supabase client is not part of the page load.
      const { supabase } = await import("@/lib/supabase");
      const id = crypto.randomUUID();
      const stamp = Date.now();
      const uploaded: ReviewPhoto[] = [];
      for (const [i, p] of photos.entries()) {
        const base = `reviews/${id}/${stamp}-${i}`;
        for (const [kind, blob] of [["full", p.full], ["thumb", p.thumb]] as const) {
          const { error: upErr } = await supabase.storage
            .from(REVIEW_BUCKET)
            .upload(`${base}-${kind}.webp`, blob, { contentType: "image/webp", cacheControl: "31536000" });
          if (upErr) throw new Error("upload");
        }
        uploaded.push({ full: `${base}-full.webp`, thumb: `${base}-thumb.webp` });
      }

      const target = String(fd.get("target") ?? "");
      const [type, ...slugParts] = target.split(":");
      const month = String(fd.get("trip_month") ?? "");
      const { error: insErr } = await supabase.from("reviews").insert({
        id,
        listing_type: target ? type : null,
        listing_slug: target ? slugParts.join(":") : null,
        author_name: name,
        author_country: String(fd.get("country") ?? "").trim() || null,
        trip_month: month ? `${month}-01` : null,
        rating,
        body,
        locale,
        photos: uploaded,
        consent: true,
        contact: String(fd.get("contact") ?? "").trim() || null,
      });
      if (insErr) {
        setError(/too many/i.test(insErr.message) ? t(locale, "reviewErrTooMany") : t(locale, "reviewErrSend"));
        return;
      }
      setDone(true);
    } catch {
      setError(t(locale, "reviewErrSend"));
    } finally {
      setSending(false);
    }
  };

  const groups = (Object.keys(TYPE_GROUP_KEY) as (keyof typeof TYPE_GROUP_KEY)[]).map((type) => ({
    type,
    items: targets.filter((x) => x.type === type),
  }));

  return (
    <form onSubmit={onSubmit} className="flex max-w-xl flex-col gap-5" noValidate>
      {/* Honeypot: invisible to people, tempting to bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <label className={labelClass}>
        {t(locale, "reviewTarget")}
        <select name="target" defaultValue={initialTarget} className={inputClass}>
          <option value="">{t(locale, "reviewTargetGeneral")}</option>
          {groups.map((g) => (
            <optgroup key={g.type} label={t(locale, TYPE_GROUP_KEY[g.type])}>
              {g.items.map((x) => (
                <option key={`${x.type}:${x.slug}`} value={`${x.type}:${x.slug}`}>
                  {x.title[locale]}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      <label className={labelClass}>
        {t(locale, "reviewName")}
        <input type="text" name="name" required minLength={2} maxLength={60} autoComplete="name" className={inputClass} />
        <span className="text-xs text-ink/60">{t(locale, "reviewNameHint")}</span>
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          {t(locale, "reviewCountry")}
          <input type="text" name="country" maxLength={60} autoComplete="country-name" className={inputClass} />
        </label>
        <label className={labelClass}>
          {t(locale, "reviewTripMonth")}
          <input type="month" name="trip_month" className={inputClass} />
        </label>
      </div>

      <fieldset className="flex flex-col gap-1 text-sm">
        <legend className="mb-1">{t(locale, "reviewRating")}</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              aria-label={`${n} ${t(locale, "reviewOutOf5")}`}
              aria-pressed={rating === n}
              className="rounded p-1 hover:bg-clay/20"
            >
              <Star width={28} height={28} aria-hidden="true" className={n <= rating ? "fill-clay text-clay" : "text-ink/30"} />
            </button>
          ))}
        </div>
      </fieldset>

      <label className={labelClass}>
        {t(locale, "reviewBody")}
        <textarea name="body" required minLength={10} maxLength={2000} rows={6} className={inputClass} />
        <span className="text-xs text-ink/60">{t(locale, "reviewBodyHint")}</span>
      </label>

      <div className="flex flex-col gap-1 text-sm">
        <span>{t(locale, "reviewPhotos")}</span>
        <span className="text-xs text-ink/60">{t(locale, "reviewPhotosHint")}</span>
        <div className="mt-2">
          <ReviewPhotoPicker locale={locale} onChange={setPhotos} onBusyChange={setBusy} />
        </div>
      </div>

      <label className={labelClass}>
        {t(locale, "reviewContact")}
        <input type="text" name="contact" maxLength={120} className={inputClass} />
        <span className="text-xs text-ink/60">{t(locale, "reviewContactHint")}</span>
      </label>

      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="consent" className="mt-1 h-4 w-4" />
        <span>{t(locale, "reviewConsent")}</span>
      </label>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={sending || busy}
        className="self-start rounded-md bg-indigo px-6 py-2.5 text-plaster transition-colors hover:bg-turquoise disabled:opacity-60"
      >
        {sending ? t(locale, "reviewSending") : t(locale, "reviewSubmit")}
      </button>
    </form>
  );
}
