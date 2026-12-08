-- Anonymous uploads: only reviews/<uuid>/<slot 0-4>-<full|thumb>.webp
alter policy "Anon uploads review photos" on storage.objects
  with check (
    bucket_id = 'review-photos'
    and name ~ '^reviews/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-4]-(full|thumb)\.webp$'
  );

-- Anonymous reviews: photos may only point at this review's own slots.
alter policy "Anyone submits pending" on public.reviews
  with check (
    status = 'pending' and source = 'site' and published_at is null
    and owner_reply is null and admin_note is null and consent
    and case
      when jsonb_typeof(photos) <> 'array' then false
      when jsonb_array_length(photos) > 5 then false
      else not exists (
        select 1
        from jsonb_array_elements(photos) with ordinality as p(item, n)
        where not coalesce(
          case when jsonb_typeof(p.item) = 'object' then
            (p.item - 'full' - 'thumb') = '{}'::jsonb
            and jsonb_typeof(p.item -> 'full') = 'string'
            and jsonb_typeof(p.item -> 'thumb') = 'string'
            and p.item ->> 'full' = format('reviews/%s/%s-full.webp', id, p.n - 1)
            and p.item ->> 'thumb' = format('reviews/%s/%s-thumb.webp', id, p.n - 1)
          end,
          false
        )
      )
    end
  );
