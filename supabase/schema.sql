create table public.scores (
  id uuid primary key default gen_random_uuid(),
  player_name text not null check (char_length(player_name) between 1 and 16),
  score integer not null check (score >= 0),
  survival_ms integer not null check (survival_ms > 0),
  max_combo integer not null default 1,
  mode text not null check (mode in ('daily','endless')),
  daily_date date,
  created_at timestamptz not null default now()
);

create index scores_daily_idx on public.scores (mode, daily_date, score desc);
create index scores_alltime_idx on public.scores (mode, score desc);

alter table public.scores enable row level security;

-- Public can read; nobody can write directly from the browser.
create policy "public read" on public.scores for select using (true);
-- No insert/update/delete policies: writes happen only via the server using the service role key.
