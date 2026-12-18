-- Life Planner · Phase 2: Google Calendar sync, Plan, Weekly Reset
-- Run this once in Supabase → SQL Editor → New query → paste → Run (after 0001).

-- ── tasks: a fingerprint of the task as it was when it last matched Google ─
alter table public.tasks add column if not exists gcal_sig text;

-- ── Google events the app must delete (queued, so deleting works offline) ─
-- The server only deletes an event if Google says the app created it for this task.
create table if not exists public.gcal_outbox (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  task_id    uuid not null,
  event_id   text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
select public.lp_protect('gcal_outbox');

-- ── your colour choice for events you didn't create in the app ────────
-- key = the event's series id (recurring) or event id. Only stored here, never written to Google.
create table if not exists public.event_categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  key        text not null,
  category   text not null check (category in ('school','training','business','people','rest')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, key)
);
select public.lp_protect('event_categories');

-- ── Weekly Reset (one row per week, week starts Sunday) ───────────────
create table if not exists public.weekly_reviews (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  week_start date not null,
  wins       text,
  hard       text,
  focus      text,
  completed  boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, week_start)
);
select public.lp_protect('weekly_reviews');
