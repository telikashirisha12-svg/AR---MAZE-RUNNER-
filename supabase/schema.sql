-- ============================================================================
-- AR Maze Runner - Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Run this SQL in your Supabase project's SQL Editor.
-- ============================================================================

-- 1. User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Maze Runner',
  avatar_color text not null default '#8BAE91',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Public profiles are readable by everyone"
  on public.profiles for select
  using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- 2. Level Progress (Levels 1..12)
create table if not exists public.level_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  level_id integer not null check (level_id between 1 and 12),
  unlocked boolean not null default false,
  completed boolean not null default false,
  best_score integer,
  best_time_seconds integer,
  attempts integer not null default 0,
  last_played_at timestamptz,
  primary key (user_id, level_id)
);

alter table public.level_progress
  drop constraint if exists level_progress_level_id_check;
alter table public.level_progress
  add constraint level_progress_level_id_check check (level_id between 1 and 12);

alter table public.level_progress enable row level security;

create policy "Users can read their own level progress"
  on public.level_progress for select
  using (auth.uid() = user_id);

create policy "Users can upsert their own level progress"
  on public.level_progress for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own level progress"
  on public.level_progress for update
  using (auth.uid() = user_id);

create policy "Users can delete their own level progress"
  on public.level_progress for delete
  using (auth.uid() = user_id);

-- 3. Individual Game Score History
create table if not exists public.game_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  level_id integer not null check (level_id between 1 and 12),
  score integer not null check (score >= 0),
  time_seconds integer not null check (time_seconds >= 0),
  completed boolean not null default true,
  played_at timestamptz not null default now()
);

alter table public.game_scores
  drop constraint if exists game_scores_level_id_check;
alter table public.game_scores
  add constraint game_scores_level_id_check check (level_id between 1 and 12);

alter table public.game_scores enable row level security;

create policy "Users can read their own game scores"
  on public.game_scores for select
  using (auth.uid() = user_id);

create policy "Users can insert their own game scores"
  on public.game_scores for insert
  with check (auth.uid() = user_id);

-- 4. Public Leaderboard View (Aggregates scores without exposing emails)
create or replace view public.leaderboard_summary as
select
  p.id as player_id,
  p.display_name,
  p.avatar_color,
  coalesce(sum(lp.best_score), 0)::integer as total_score,
  count(lp.level_id) filter (where lp.completed = true)::integer as completed_levels,
  min(lp.best_time_seconds) filter (where lp.completed = true)::integer as best_time_seconds
from public.profiles p
left join public.level_progress lp on lp.user_id = p.id
group by p.id, p.display_name, p.avatar_color
order by total_score desc, best_time_seconds asc nulls last;

grant select on public.leaderboard_summary to anon, authenticated;

-- 5. Automatically create profile & unlock Level 1 on new user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_color)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1), 'Maze Runner'),
    '#8BAE91'
  );

  insert into public.level_progress (user_id, level_id, unlocked)
  values (new.id, 1, true);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
