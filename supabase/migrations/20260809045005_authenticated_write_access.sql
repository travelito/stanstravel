create policy "Authenticated write access" on public.tours
  for all
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated write access" on public.excursions
  for all
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated write access" on public.transfers
  for all
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated write access" on public.train_tickets
  for all
  to authenticated
  using (true)
  with check (true);
