with ru(city, name) as (
  values ('Tashkent','Ташкент'), ('Samarkand','Самарканд'), ('Bukhara','Бухара'), ('Khiva','Хива')
)
update public.train_tickets t set
  slug = lower(t.from_city) || '-to-' || lower(t.to_city) || '-afrosiyob-train',
  title = jsonb_build_object(
    'ru', f.name || ' — ' || d.name || ': билет на поезд Афросиаб',
    'en', t.from_city || ' to ' || t.to_city || ' Train Ticket (Afrosiyob)'
  ),
  updated_at = current_date
from ru f, ru d
where f.city = t.from_city and d.city = t.to_city and t.train = 'Afrosiyob';
