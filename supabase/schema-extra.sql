-- То, что есть в базе, но не записано в migrations/ (добавлялось напрямую).
-- Снято с боевой базы 2026-12-07. Выполнять после файлов из migrations/.
-- Служебная функция Supabase rls_auto_enable сюда не включена.

alter table public.excursions
  add column if not exists highlights jsonb,
  add column if not exists itinerary jsonb,
  add column if not exists included jsonb,
  add column if not exists not_included jsonb,
  add column if not exists tour_type text,
  add column if not exists guide_language text,
  add column if not exists pickup_included boolean;

alter table public.transfers
  add column if not exists photos jsonb not null default '[]'::jsonb;

create or replace function public.append_transfer_photo(p_slug text, p_photo jsonb) returns void
language sql as $$
  update public.transfers set photos = photos || jsonb_build_array(p_photo)
  where slug = p_slug and jsonb_array_length(photos) < 10;
$$;

create or replace function public.remove_transfer_photo(p_slug text, p_index int) returns void
language sql as $$
  update public.transfers set photos = photos - p_index where slug = p_slug;
$$;

create or replace function public.reorder_transfer_photo(p_slug text, p_from int, p_to int) returns void
language plpgsql as $$
declare
  arr jsonb;
  moved jsonb;
  n int;
begin
  select photos into arr from public.transfers where slug = p_slug for update;
  if arr is null then return; end if;
  n := jsonb_array_length(arr);
  if p_from < 0 or p_from >= n or p_to < 0 or p_to >= n or p_from = p_to then
    return;
  end if;
  moved := arr -> p_from;
  arr := arr - p_from;
  arr := jsonb_insert(arr, array[p_to::text], moved, false);
  update public.transfers set photos = arr where slug = p_slug;
end;
$$;
