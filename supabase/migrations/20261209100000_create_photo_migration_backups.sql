create table if not exists public.photo_migration_backups (
  id uuid primary key default gen_random_uuid(),
  entity text not null check (entity in ('tours', 'excursions', 'transfers')),
  slug text not null check (char_length(slug) between 1 and 180),
  old_photos jsonb not null check (jsonb_typeof(old_photos) = 'array' and jsonb_array_length(old_photos) between 1 and 10),
  new_photos jsonb not null check (jsonb_typeof(new_photos) = 'array' and jsonb_array_length(new_photos) between 1 and 10),
  status text not null default 'pending' check (status in ('pending', 'completed', 'rolled_back')),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  rolled_back_at timestamptz,
  constraint photo_migration_backups_photo_counts_match check (jsonb_array_length(old_photos) = jsonb_array_length(new_photos))
);

create index if not exists photo_migration_backups_entity_slug_created_idx
  on public.photo_migration_backups (entity, slug, created_at desc);

alter table public.photo_migration_backups enable row level security;

revoke all on table public.photo_migration_backups from anon, authenticated;
grant select, insert, update, delete on table public.photo_migration_backups to authenticated;

drop policy if exists "Only StansTravel admin can access photo migration backups" on public.photo_migration_backups;
create policy "Only StansTravel admin can access photo migration backups"
  on public.photo_migration_backups
  for all
  to authenticated
  using ((select auth.uid()) = '441723f0-b588-4ac1-84b5-e2bce82ba52d'::uuid)
  with check ((select auth.uid()) = '441723f0-b588-4ac1-84b5-e2bce82ba52d'::uuid);
