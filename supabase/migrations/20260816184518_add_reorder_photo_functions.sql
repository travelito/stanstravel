create or replace function public.reorder_tour_photo(p_slug text, p_from int, p_to int) returns void
language plpgsql as $$
declare
  arr jsonb;
  moved jsonb;
  n int;
begin
  select photos into arr from public.tours where slug = p_slug for update;
  if arr is null then return; end if;
  n := jsonb_array_length(arr);
  if p_from < 0 or p_from >= n or p_to < 0 or p_to >= n or p_from = p_to then
    return;
  end if;
  moved := arr -> p_from;
  arr := arr - p_from;
  arr := jsonb_insert(arr, array[p_to::text], moved, false);
  update public.tours set photos = arr where slug = p_slug;
end;
$$;

create or replace function public.reorder_excursion_photo(p_slug text, p_from int, p_to int) returns void
language plpgsql as $$
declare
  arr jsonb;
  moved jsonb;
  n int;
begin
  select photos into arr from public.excursions where slug = p_slug for update;
  if arr is null then return; end if;
  n := jsonb_array_length(arr);
  if p_from < 0 or p_from >= n or p_to < 0 or p_to >= n or p_from = p_to then
    return;
  end if;
  moved := arr -> p_from;
  arr := arr - p_from;
  arr := jsonb_insert(arr, array[p_to::text], moved, false);
  update public.excursions set photos = arr where slug = p_slug;
end;
$$;

revoke execute on function public.reorder_tour_photo(text, int, int) from public;
grant  execute on function public.reorder_tour_photo(text, int, int) to authenticated;
revoke execute on function public.reorder_excursion_photo(text, int, int) from public;
grant  execute on function public.reorder_excursion_photo(text, int, int) to authenticated;
