-- Life Planner · Phase 1: foundation
-- Run this once in Supabase → SQL Editor → New query → paste → Run.
-- Every table is locked to the signed-in user with row-level security (RLS).

-- ── helpers ─────────────────────────────────────────────────────────────
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- Adds RLS + an "only my own rows" policy + updated_at trigger to a table.
create or replace function public.lp_protect(tbl text)
returns void language plpgsql as $$
begin
  execute format('alter table public.%I enable row level security', tbl);
  execute format('drop policy if exists "own rows" on public.%I', tbl);
  execute format(
    'create policy "own rows" on public.%I for all to authenticated
       using (user_id = (select auth.uid()))
       with check (user_id = (select auth.uid()))', tbl);
  execute format('drop trigger if exists touch on public.%I', tbl);
  execute format(
    'create trigger touch before update on public.%I
       for each row execute function public.touch_updated_at()', tbl);
end $$;

-- ── settings (one row per user) ─────────────────────────────────────────
create table if not exists public.settings (
  user_id            uuid primary key default auth.uid() references auth.users on delete cascade,
  period_start       date,
  cold_sore_protocol boolean not null default false,
  shabbat_mode       boolean not null default true,
  race_name          text not null default 'Half marathon',
  race_date          date,
  driving_test_date  date,
  rate_mode          text not null default 'live' check (rate_mode in ('live','manual')),
  usd_ils_rate       numeric(8,4) not null default 3.6,
  rate_updated_at    timestamptz,
  bread_prices       jsonb not null default '{
    "plain": 35, "garlic": 42, "rosemary_garlic": 44, "cinnamon_sugar": 42,
    "olive": 44, "chocolate_chip": 44, "pesto": 50,
    "seasonal": 45, "seasonal_name": "Seasonal",
    "spelt_per_batch": 17, "delivery": 5, "free_delivery_min": 100
  }'::jsonb,
  calendars          jsonb not null default '{}'::jsonb,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
select public.lp_protect('settings');

-- ── projects ────────────────────────────────────────────────────────────
create table if not exists public.projects (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null,
  color      text,
  archived   boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
select public.lp_protect('projects');

-- ── tasks ───────────────────────────────────────────────────────────────
create table if not exists public.tasks (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  title          text not null,
  notes          text,
  date           date,                 -- null = unscheduled
  start_time     time,                 -- null = any time that day
  duration_min   int not null default 30,
  project_id     uuid references public.projects on delete set null,
  category       text check (category in ('school','training','business','people','rest')),
  priority       boolean not null default false, -- one of today's top 3
  done           boolean not null default false,
  done_at        timestamptz,
  on_calendar    boolean not null default false, -- should live in Google Calendar (Phase 2)
  gcal_event_id  text,
  gcal_etag      text,
  sort           double precision not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists tasks_user_date on public.tasks (user_id, date);
select public.lp_protect('tasks');

-- ── inbox (quick capture) ───────────────────────────────────────────────
create table if not exists public.inbox_items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  text        text not null,
  parsed_title text,
  parsed_date date,
  parsed_time time,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
select public.lp_protect('inbox_items');

-- ── Google tokens: SERVER ONLY. RLS on, no policies → browser can't read it.
create table if not exists public.google_tokens (
  user_id       uuid primary key references auth.users on delete cascade,
  email         text,
  refresh_token text not null,
  updated_at    timestamptz not null default now()
);
alter table public.google_tokens enable row level security;

-- ── photo storage (private bucket, one folder per user) ─────────────────
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

drop policy if exists "photos: own folder" on storage.objects;
create policy "photos: own folder" on storage.objects for all to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
