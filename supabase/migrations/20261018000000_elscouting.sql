-- elscouting database
-- Run this once in Supabase: SQL Editor > New query > paste > Run
-- (or with the Supabase CLI: supabase db push)
--
-- Every row belongs to the signed-in user (user_id) and row level security
-- makes sure each person only ever sees and changes their own data.
-- Ids are created in the app (uuid), so records made offline keep their id when they sync.

create table if not exists public.competitions (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  name        text not null,
  country     text,
  season      text,
  age_group   text,
  tier        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.teams (
  id              uuid primary key,
  user_id         uuid not null default auth.uid() references auth.users on delete cascade,
  competition_id  uuid references public.competitions on delete set null,
  name            text not null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.players (
  id           uuid primary key,
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  team_id      uuid references public.teams on delete set null,
  name         text not null,
  number       text,
  position     text,               -- GK, RB, CB, LB, RWB, LWB, DM, CM, AM, RW, LW, ST
  dob          date,
  nationality  text,
  height       text,
  foot         text,               -- Right, Left, Both
  build        text,               -- Slim, Athletic, Powerful
  pronoun      text default 'he',  -- he, she, they (used in reports)
  maturity     text,               -- Early developer, On time, Late developer
  info         text,               -- background info, stats from data sites
  watch        boolean not null default false,
  source       text default 'manual',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.observations (
  id              uuid primary key,
  user_id         uuid not null default auth.uid() references auth.users on delete cascade,
  player_id       uuid not null references public.players on delete cascade,
  competition_id  uuid references public.competitions on delete set null,
  date            date,
  opponent        text,
  mode            text default 'live',        -- live or video
  position        text,                       -- position played in this match
  minutes         integer,
  quick           boolean not null default false,
  ratings         jsonb not null default '{}', -- {"first_touch": 4, "pressing": "NO", ...}
  headline        jsonb not null default '{}', -- quick mode: {"In possession": 4, "Physical": 3, ...}
  notes           jsonb not null default '[]', -- [{"group": "In possession", "minute": "23", "text": "..."}]
  current_level   smallint check (current_level between 1 and 5),
  potential       smallint check (potential between 1 and 5),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.reports (
  id               uuid primary key,
  user_id          uuid not null default auth.uid() references auth.users on delete cascade,
  player_id        uuid not null references public.players on delete cascade,
  format           text not null,   -- structured or narrative
  text             text,
  recommendation   text,            -- A, B, C, D
  suggested        text,
  override_reason  text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists teams_competition_idx on public.teams (competition_id);
create index if not exists players_team_idx on public.players (team_id);
create index if not exists observations_player_idx on public.observations (player_id);
create index if not exists reports_player_idx on public.reports (player_id);

-- Row level security: only your own rows
do $$
declare t text;
begin
  foreach t in array array['competitions','teams','players','observations','reports'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format('create policy "own rows" on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;
