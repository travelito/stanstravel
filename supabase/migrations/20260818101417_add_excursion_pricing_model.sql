alter table public.excursions
  add column pricing_model text not null default 'per_person'
    check (pricing_model in ('per_person', 'group')),
  add column price_tiers jsonb;

comment on column public.excursions.pricing_model is
  'per_person: price_usd is charged per traveler. group: price_tiers defines fixed total prices per group-size range.';
comment on column public.excursions.price_tiers is
  'Array of {from, to, price} objects, only used when pricing_model = ''group''. Ranges may have gaps (booking widget shows a contact-us message for uncovered sizes) but must not overlap.';
