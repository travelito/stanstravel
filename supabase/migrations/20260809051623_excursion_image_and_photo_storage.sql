alter table public.excursions add column image text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 5242880,
        array['image/jpeg','image/png','image/webp']);

create policy "Authenticated write access" on storage.objects
  for all
  to authenticated
  using (bucket_id = 'listing-photos')
  with check (bucket_id = 'listing-photos');
