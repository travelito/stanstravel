-- Admin check by the single owner's id (not "any authenticated user").
create or replace function public.is_review_admin()
returns boolean language sql stable
as $$ select auth.uid() = '441723f0-b588-4ac1-84b5-e2bce82ba52d'::uuid $$;

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  source text not null default 'site' check (source in ('site','admin')),
  listing_type text check (listing_type in ('tour','excursion','transfer','train_ticket')),
  listing_slug text check (listing_slug is null or char_length(listing_slug) <= 120),
  author_name text not null check (char_length(btrim(author_name)) between 2 and 60 and author_name !~* '(https?://|www\.)'),
  author_country text check (author_country is null or char_length(author_country) <= 60),
  trip_month date,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(btrim(body)) between 10 and 2000 and body !~* '(https?://|www\.)'),
  locale text not null default 'ru' check (locale in ('ru','en')),
  photos jsonb not null default '[]'::jsonb check (jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) <= 5),
  consent boolean not null check (consent),
  contact text check (contact is null or char_length(contact) <= 120),
  owner_reply text check (owner_reply is null or char_length(owner_reply) <= 2000),
  owner_reply_at timestamptz,
  admin_note text check (admin_note is null or char_length(admin_note) <= 1000),
  check ((listing_type is null) = (listing_slug is null))
);
comment on table public.reviews is 'Traveler reviews. Anon may only INSERT pending rows and read approved rows (public columns only). contact, admin_note, consent are private.';

create index reviews_status_created_idx on public.reviews (status, created_at desc);
create index reviews_listing_idx on public.reviews (listing_type, listing_slug) where status = 'approved';

create or replace function public.reviews_before_write()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' and not public.is_review_admin() then
    -- crude global flood brake: at most 30 new reviews per hour in total
    if (select count(*) from public.reviews where created_at > now() - interval '1 hour') >= 30 then
      raise exception 'too many reviews, try again later';
    end if;
  end if;
  if new.status = 'approved' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end $$;
create trigger reviews_before_write before insert or update on public.reviews
  for each row execute function public.reviews_before_write();

alter table public.reviews enable row level security;

revoke all on public.reviews from anon, authenticated;
grant select (id, created_at, published_at, status, source, listing_type, listing_slug, author_name,
  author_country, trip_month, rating, body, locale, photos, owner_reply, owner_reply_at)
  on public.reviews to anon;
grant insert (id, listing_type, listing_slug, author_name, author_country, trip_month, rating, body,
  locale, photos, consent, contact) on public.reviews to anon;
grant select, insert, update, delete on public.reviews to authenticated;

create policy "Public reads approved" on public.reviews for select to anon, authenticated
  using (status = 'approved');
create policy "Anyone submits pending" on public.reviews for insert to anon
  with check (status = 'pending' and source = 'site' and published_at is null
    and owner_reply is null and admin_note is null and consent);
create policy "Admin full access" on public.reviews for all to authenticated
  using (public.is_review_admin()) with check (public.is_review_admin());

-- Storage: separate public bucket, webp only, 100 KB cap per file.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', true, 102400, array['image/webp']);

create policy "Anon uploads review photos" on storage.objects for insert to anon
  with check (bucket_id = 'review-photos' and name like 'reviews/%' and lower(storage.extension(name)) = 'webp');
create policy "Admin manages review photos" on storage.objects for all to authenticated
  using (bucket_id = 'review-photos' and public.is_review_admin())
  with check (bucket_id = 'review-photos' and public.is_review_admin());
