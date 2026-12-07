alter table tours
  add column pricing_model text not null default 'per_person'
    check (pricing_model = any (array['per_person','group'])),
  add column price_tiers jsonb,
  add column itinerary jsonb,
  add column included jsonb,
  add column not_included jsonb,
  add column tour_type text,
  add column guide_language text,
  add column pickup_included boolean;

comment on column tours.price_tiers is 'Array of {from, to, price} objects, only used when pricing_model = ''group''. Ranges may have gaps (booking widget shows a contact-us message for uncovered sizes) but must not overlap.';
comment on column tours.itinerary is 'Bilingual jsonb {ru: string[], en: string[]} — ordered route stops, no times';
comment on column tours.included is 'Bilingual jsonb {ru: string[], en: string[]} — what is included';
comment on column tours.not_included is 'Bilingual jsonb {ru: string[], en: string[]} — what is not included';
comment on column tours.tour_type is 'e.g. private / group — filled manually only';
comment on column tours.guide_language is 'Guide language(s) — filled manually only';
comment on column tours.pickup_included is 'Whether hotel pickup is included — filled manually only';
comment on column tours.pricing_model is 'per_person: price_usd is charged per traveler. group: price_tiers defines fixed total prices per group-size range.';
