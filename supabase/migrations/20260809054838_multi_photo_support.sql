alter table public.tours add column if not exists photos jsonb not null default '[]'::jsonb;
alter table public.excursions add column if not exists photos jsonb not null default '[]'::jsonb;

create or replace function public.append_tour_photo(p_slug text, p_photo jsonb) returns void
language sql as $$
  update public.tours set photos = photos || jsonb_build_array(p_photo)
  where slug = p_slug and jsonb_array_length(photos) < 10;
$$;

create or replace function public.remove_tour_photo(p_slug text, p_index int) returns void
language sql as $$
  update public.tours set photos = photos - p_index where slug = p_slug;
$$;

create or replace function public.append_excursion_photo(p_slug text, p_photo jsonb) returns void
language sql as $$
  update public.excursions set photos = photos || jsonb_build_array(p_photo)
  where slug = p_slug and jsonb_array_length(photos) < 10;
$$;

create or replace function public.remove_excursion_photo(p_slug text, p_index int) returns void
language sql as $$
  update public.excursions set photos = photos - p_index where slug = p_slug;
$$;

revoke execute on function public.append_tour_photo(text, jsonb) from public;
grant  execute on function public.append_tour_photo(text, jsonb) to authenticated;

revoke execute on function public.remove_tour_photo(text, int) from public;
grant  execute on function public.remove_tour_photo(text, int) to authenticated;

revoke execute on function public.append_excursion_photo(text, jsonb) from public;
grant  execute on function public.append_excursion_photo(text, jsonb) to authenticated;

revoke execute on function public.remove_excursion_photo(text, int) from public;
grant  execute on function public.remove_excursion_photo(text, int) to authenticated;
