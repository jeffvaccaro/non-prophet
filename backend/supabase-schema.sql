-- Non-Prophet Shared Leaderboard — Supabase Postgres Schema
-- Paste into the Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)

create table if not exists public.leaderboard (
  id bigint generated always as identity primary key,
  device_id text not null check (char_length(device_id) between 4 and 64),
  name text not null check (char_length(name) between 1 and 48),
  church text not null check (char_length(church) between 1 and 48),
  ending text not null check (ending in (
    'realdeal','saint','fraud','televangelist','mediocrity',
    'indicted','foreclosed','takeover','abandoned','overlord','redeemed'
  )),
  souls bigint not null default 0 check (souls >= 0 and souls < 1000000000000),
  souls_lost bigint not null default 0 check (souls_lost >= 0 and souls_lost < 1000000000000),
  lives integer not null default 0 check (lives >= 0 and lives < 100000000),
  harmed integer not null default 0 check (harmed >= 0 and harmed < 100000000),
  personal bigint not null default 0 check (personal >= 0 and personal < 1000000000000),
  years integer not null default 1 check (years between 1 and 70),
  scandals integer not null default 0 check (scandals between 0 and 50),
  other_side boolean not null default false,
  blessed boolean not null default false,
  room_code text check (room_code is null or char_length(room_code) <= 24),
  created_at timestamptz not null default now()
);

create index if not exists idx_lb_created on public.leaderboard (created_at desc);
create index if not exists idx_lb_souls on public.leaderboard (souls desc);
create index if not exists idx_lb_lost on public.leaderboard (souls_lost desc);
create index if not exists idx_lb_personal on public.leaderboard (personal desc);
create index if not exists idx_lb_lives on public.leaderboard (lives desc);
create index if not exists idx_lb_years on public.leaderboard (years asc);
create index if not exists idx_leaderboard_room_code on public.leaderboard (room_code) where room_code is not null;

alter table public.leaderboard enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert on table public.leaderboard to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

create policy "Anyone can view leaderboard"
  on public.leaderboard for select using (true);

create policy "Anyone can submit a finished run"
  on public.leaderboard for insert with check (true);
