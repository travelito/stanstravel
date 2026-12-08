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

create policy "Admin insert access" on public.tours
  for insert to authenticated
  with check ((select public.is_site_admin()));

create policy "Admin update access" on public.tours
  for update to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "Admin delete access" on public.tours
  for delete to authenticated
  using ((select public.is_site_admin()));

create policy "Admin insert access" on public.excursions
  for insert to authenticated
  with check ((select public.is_site_admin()));

create policy "Admin update access" on public.excursions
  for update to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "Admin delete access" on public.excursions
  for delete to authenticated
  using ((select public.is_site_admin()));

create policy "Admin insert access" on public.transfers
  for insert to authenticated
  with check ((select public.is_site_admin()));

create policy "Admin update access" on public.transfers
  for update to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "Admin delete access" on public.transfers
  for delete to authenticated
  using ((select public.is_site_admin()));

create policy "Admin insert access" on public.train_tickets
  for insert to authenticated
  with check ((select public.is_site_admin()));

create policy "Admin update access" on public.train_tickets
  for update to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "Admin delete access" on public.train_tickets
  for delete to authenticated
  using ((select public.is_site_admin()));

-- Public bucket URLs remain readable; only the administrator can manage objects.
drop policy if exists "Authenticated write access" on storage.objects;
create policy "Admin manages listing photos" on storage.objects
  for all to authenticated
  using (bucket_id = 'listing-photos' and (select public.is_site_admin()))
  with check (bucket_id = 'listing-photos' and (select public.is_site_admin()));

-- RPC helpers are only needed by signed-in admin sessions. RLS remains the
-- final authorization boundary for the underlying content rows.
revoke all on function public.append_transfer_photo(text, jsonb) from public, anon;
revoke all on function public.remove_transfer_photo(text, integer) from public, anon;
revoke all on function public.reorder_transfer_photo(text, integer, integer) from public, anon;
revoke all on function public.reorder_tour_photo(text, integer, integer) from public, anon;
revoke all on function public.remove_tour_photo(text, integer) from public, anon;
revoke all on function public.append_excursion_photo(text, jsonb) from public, anon;
revoke all on function public.remove_excursion_photo(text, integer) from public, anon;
revoke all on function public.reorder_excursion_photo(text, integer, integer) from public, anon;
revoke all on function public.append_tour_photo(text, jsonb) from public, anon;

grant execute on function public.append_transfer_photo(text, jsonb) to authenticated;
grant execute on function public.remove_transfer_photo(text, integer) to authenticated;
grant execute on function public.reorder_transfer_photo(text, integer, integer) to authenticated;
grant execute on function public.reorder_tour_photo(text, integer, integer) to authenticated;
grant execute on function public.remove_tour_photo(text, integer) to authenticated;
grant execute on function public.append_excursion_photo(text, jsonb) to authenticated;
grant execute on function public.remove_excursion_photo(text, integer) to authenticated;
grant execute on function public.reorder_excursion_photo(text, integer, integer) to authenticated;
grant execute on function public.append_tour_photo(text, jsonb) to authenticated;

-- These invoker RPCs use fully qualified table names; pin their search_path
-- so a caller cannot influence object resolution.
alter function public.append_transfer_photo(text, jsonb) set search_path = '';
alter function public.remove_transfer_photo(text, integer) set search_path = '';
alter function public.reorder_transfer_photo(text, integer, integer) set search_path = '';
alter function public.reorder_tour_photo(text, integer, integer) set search_path = '';
alter function public.remove_tour_photo(text, integer) set search_path = '';
alter function public.append_excursion_photo(text, jsonb) set search_path = '';
alter function public.remove_excursion_photo(text, integer) set search_path = '';
alter function public.reorder_excursion_photo(text, integer, integer) set search_path = '';
alter function public.append_tour_photo(text, jsonb) set search_path = '';

-- rls_auto_enable is a SECURITY DEFINER event-trigger function, not a public
-- RPC. Its trigger can continue to invoke it; API roles must not call it.
revoke all on function public.rls_auto_enable() from public, anon, authenticated;

-- Harden the existing SECURITY DEFINER review trigger against search_path shadowing.
alter function public.reviews_before_write() set search_path = '';
