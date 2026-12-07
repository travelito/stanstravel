-- Restrict all content mutations and listing-photo storage to the site administrator.
-- Public SELECT policies remain unchanged so the public website keeps working.

create or replace function public.is_site_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select (select auth.uid()) = '441723f0-b588-4ac1-84b5-e2bce82ba52d'::uuid;
$$;

revoke all on function public.is_site_admin() from public, anon;
grant execute on function public.is_site_admin() to authenticated;

-- Content tables: retain public read access; restrict all authenticated writes.
drop policy if exists "Authenticated write access" on public.tours;
drop policy if exists "Authenticated write access" on public.excursions;
drop policy if exists "Authenticated write access" on public.transfers;
drop policy if exists "Authenticated write access" on public.train_tickets;

create policy "Admin write access" on public.tours
  for all to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "Admin write access" on public.excursions
  for all to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "Admin write access" on public.transfers
  for all to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "Admin write access" on public.train_tickets
  for all to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

-- Public bucket URLs remain readable; only the administrator can manage objects.
drop policy if exists "Authenticated write access" on storage.objects;
create policy "Admin manages listing photos" on storage.objects
  for all to authenticated
  using (bucket_id = 'listing-photos' and (select public.is_site_admin()))
  with check (bucket_id = 'listing-photos' and (select public.is_site_admin()));
