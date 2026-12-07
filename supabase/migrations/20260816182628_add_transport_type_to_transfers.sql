alter table public.transfers add column if not exists transport_type text;
update public.transfers set transport_type = 'Частный автомобиль' where transport_type is null;
alter table public.transfers alter column transport_type set not null;
