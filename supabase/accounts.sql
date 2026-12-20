begin;
create table if not exists public.pilots (
 id uuid primary key default gen_random_uuid(),
 code text unique not null default upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),
 identity_key text unique not null,
 credential jsonb,
 data jsonb not null default '{}',
 revision int not null default 0,
 claimed date
);
create table if not exists public.pilot_sessions (
 token text primary key, pilot uuid references pilots on delete cascade not null,
 expires timestamptz not null default now()+interval '30 days'
);
create table if not exists public.pilot_challenges (
 challenge text primary key, kind text not null,
 expires timestamptz not null default now()+interval '5 minutes'
);
create table if not exists public.rivals (
 owner_id uuid references pilots on delete cascade,
 rival_id uuid references pilots on delete cascade,
 primary key(owner_id,rival_id), check(owner_id<>rival_id)
);
alter table pilots enable row level security;
alter table pilot_sessions enable row level security;
alter table pilot_challenges enable row level security;
alter table rivals enable row level security;
alter table scores add column if not exists pilot_id uuid references pilots on delete set null;
create index if not exists scores_pilot_idx on scores(pilot_id,mode,score desc);
commit;
