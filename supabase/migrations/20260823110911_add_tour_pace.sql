alter table excursions
  add column tour_pace text check (tour_pace in ('walking', 'transport', 'mixed'));

alter table tours
  add column tour_pace text check (tour_pace in ('walking', 'transport', 'mixed'));
