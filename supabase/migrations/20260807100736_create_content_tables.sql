-- Tours
create table if not exists tours (
  slug text primary key,
  city text not null,
  duration_value numeric not null,
  duration_unit text not null check (duration_unit in ('hours', 'days')),
  price_usd numeric not null,
  updated_at date not null default current_date,
  title jsonb not null,        -- { ru: "...", en: "..." }
  summary jsonb not null,      -- { ru: "...", en: "..." }
  description jsonb not null,  -- { ru: ["...","..."], en: ["...","..."] }
  highlights jsonb not null,   -- { ru: ["...","..."], en: ["...","..."] }
  image text
);

-- Excursions
create table if not exists excursions (
  slug text primary key,
  city text not null,
  duration_hours numeric not null,
  price_usd numeric not null,
  updated_at date not null default current_date,
  title jsonb not null,
  summary jsonb not null
);

-- Transfers
create table if not exists transfers (
  slug text primary key,
  from_city text not null,
  to_city text not null,
  price_usd numeric not null,
  duration_hours numeric not null,
  updated_at date not null default current_date,
  title jsonb not null,
  summary jsonb not null
);

-- Train tickets
create table if not exists train_tickets (
  slug text primary key,
  from_city text not null,
  to_city text not null,
  train text not null,
  price_usd numeric not null,
  duration_hours numeric not null,
  updated_at date not null default current_date,
  title jsonb not null,
  summary jsonb not null
);

-- Enable RLS on all
alter table tours enable row level security;
alter table excursions enable row level security;
alter table transfers enable row level security;
alter table train_tickets enable row level security;

-- Public read access (this is a public tourism website — everyone can view listings)
create policy "Public read access" on tours for select using (true);
create policy "Public read access" on excursions for select using (true);
create policy "Public read access" on transfers for select using (true);
create policy "Public read access" on train_tickets for select using (true);
