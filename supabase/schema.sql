-- Commit Gardens: run this once in the Supabase SQL editor.

create table if not exists public.garden_snapshots (
  id            uuid primary key default gen_random_uuid(),
  username      text        not null,
  display_name  text,
  year          int         not null check (year between 2008 and 2100),
  month         int         not null check (month between 1 and 12),
  commits       int         not null default 0,
  -- The full MonthData the poster was grown from, so a snapshot can be redrawn later.
  data          jsonb       not null,
  -- PNG delivery URL on Cloudinary (null until the poster has been uploaded).
  poster_url    text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (username, year, month)
);

create index if not exists garden_snapshots_recent_idx
  on public.garden_snapshots (updated_at desc);

alter table public.garden_snapshots enable row level security;

-- Anyone can look at shared gardens (this powers the /explore gallery).
drop policy if exists "Shared gardens are public" on public.garden_snapshots;
create policy "Shared gardens are public"
  on public.garden_snapshots
  for select
  to anon, authenticated
  using (true);

-- There are deliberately no insert, update or delete policies.
-- Only the server, using the service role key, can write snapshots.
