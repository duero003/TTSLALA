-- Sesi 12: Leaderboard functions
-- Dipakai oleh GET /api/leaderboard?period=daily|weekly|all
-- SECURITY DEFINER karena tabel `scores` tidak punya policy publik (section 12 PRD).
-- Fungsi ini satu-satunya jalan baca agregat skor dari luar server route.

-- 1) Harian: skor Daily Challenge hari ini (atau tanggal tertentu)
create or replace function public.leaderboard_daily(p_date date default (now() at time zone 'Asia/Jakarta')::date)
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  score integer,
  completed_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select s.user_id, pr.display_name, pr.avatar_url, s.score, s.completed_at
  from public.scores s
  join public.profiles_public pr on pr.id = s.user_id
  where s.is_daily = true and s.daily_date = p_date
  order by s.score desc, s.completed_at asc
$$;

-- 2) Mingguan: total skor dalam minggu WIB (Senin-Minggu) yang mengandung tanggal p_date
create or replace function public.leaderboard_weekly(p_date date default (now() at time zone 'Asia/Jakarta')::date)
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  total_score bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with bounds as (
    select
      p_date - (extract(isodow from p_date)::int - 1) as week_start,
      p_date + (7 - extract(isodow from p_date)::int) as week_end
  )
  select s.user_id, pr.display_name, pr.avatar_url, sum(s.score)::bigint as total_score
  from public.scores s
  join public.profiles_public pr on pr.id = s.user_id
  cross join bounds b
  where s.counts_for_leaderboard = true
    and (s.completed_at at time zone 'Asia/Jakarta')::date between b.week_start and b.week_end
  group by s.user_id, pr.display_name, pr.avatar_url
  order by total_score desc
$$;

-- 3) Sepanjang waktu
create or replace function public.leaderboard_alltime()
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  total_score bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select s.user_id, pr.display_name, pr.avatar_url, sum(s.score)::bigint as total_score
  from public.scores s
  join public.profiles_public pr on pr.id = s.user_id
  where s.counts_for_leaderboard = true
  group by s.user_id, pr.display_name, pr.avatar_url
  order by total_score desc
$$;

grant execute on function public.leaderboard_daily(date) to anon, authenticated;
grant execute on function public.leaderboard_weekly(date) to anon, authenticated;
grant execute on function public.leaderboard_alltime() to anon, authenticated;
