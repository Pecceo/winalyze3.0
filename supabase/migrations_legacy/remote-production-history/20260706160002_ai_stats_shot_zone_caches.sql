-- Shotmap features per il modello AI Stats v2:
-- dove tira il giocatore (mix di zone + qualita' xg/xgot) e dove concede l'avversario.
-- Fonte: ballcoordinates (7 leghe top, ~25 tiri/partita, 99.8% mappato).

create table if not exists public.ai_stats_player_shot_profile (
  player_id integer not null,
  league_id integer not null,
  season_id integer not null,
  shots_total integer not null,
  sot_total integer not null,
  goals_total integer not null,
  fixtures_n integer not null,
  box_central_share numeric,
  box_wide_share numeric,
  outside_share numeric,
  sot_rate numeric,
  xg_per_shot numeric,
  xgot_per_shot numeric,
  refreshed_at timestamptz not null default now(),
  primary key (player_id, league_id, season_id)
);

create table if not exists public.ai_stats_team_shot_concession (
  team_id integer not null,
  league_id integer not null,
  season_id integer not null,
  matches_n integer not null,
  shots_conceded_pm numeric,
  sot_conceded_pm numeric,
  box_central_conceded_pm numeric,
  box_wide_conceded_pm numeric,
  outside_conceded_pm numeric,
  sot_rate_allowed numeric,
  xg_per_shot_allowed numeric,
  refreshed_at timestamptz not null default now(),
  primary key (team_id, league_id, season_id)
);

create table if not exists public.ai_stats_league_shot_zone_averages (
  league_id integer not null,
  season_id integer not null,
  matches_n integer not null,
  box_central_pm numeric,
  box_wide_pm numeric,
  outside_pm numeric,
  shots_pm numeric,
  sot_rate numeric,
  refreshed_at timestamptz not null default now(),
  primary key (league_id, season_id)
);

create or replace function public.refresh_ai_stats_shot_zone_caches()
returns jsonb
language sql
as $$
with base as (
  select
    bc.player_id,
    f.league_id,
    f.season_id,
    bc.fixture_id,
    case when bc.team_id = f.home_team_id then f.away_team_id else f.home_team_id end as defending_team_id,
    case
      when bc.playercoordinates_x <= 16 and bc.playercoordinates_y between 36 and 64 then 'box_central'
      when bc.playercoordinates_x <= 16 and bc.playercoordinates_y between 20 and 80 then 'box_wide'
      else 'outside'
    end as zone,
    (bc.shottype in ('save','goal'))::int as is_sot,
    (coalesce(bc.is_goal, false))::int as is_goal_i,
    bc.xg,
    bc.xgot
  from public.ballcoordinates bc
  join public.fixtures f on f.id = bc.fixture_id
  where upper(coalesce(f.status,'')) in ('FT','AET','PEN')
    and f.league_id is not null
    and f.season_id is not null
    and bc.team_id in (f.home_team_id, f.away_team_id)
    and bc.playercoordinates_x is not null
    and bc.playercoordinates_y is not null
),
up_player as (
  insert into public.ai_stats_player_shot_profile as t
    (player_id, league_id, season_id, shots_total, sot_total, goals_total, fixtures_n,
     box_central_share, box_wide_share, outside_share, sot_rate, xg_per_shot, xgot_per_shot, refreshed_at)
  select
    player_id, league_id, season_id,
    count(*), sum(is_sot), sum(is_goal_i), count(distinct fixture_id),
    avg((zone = 'box_central')::int)::numeric,
    avg((zone = 'box_wide')::int)::numeric,
    avg((zone = 'outside')::int)::numeric,
    avg(is_sot)::numeric,
    avg(xg)::numeric,
    avg(coalesce(xgot, 0))::numeric,
    now()
  from base
  where player_id is not null
  group by 1, 2, 3
  having count(*) >= 5
  on conflict (player_id, league_id, season_id) do update set
    shots_total = excluded.shots_total,
    sot_total = excluded.sot_total,
    goals_total = excluded.goals_total,
    fixtures_n = excluded.fixtures_n,
    box_central_share = excluded.box_central_share,
    box_wide_share = excluded.box_wide_share,
    outside_share = excluded.outside_share,
    sot_rate = excluded.sot_rate,
    xg_per_shot = excluded.xg_per_shot,
    xgot_per_shot = excluded.xgot_per_shot,
    refreshed_at = now()
  returning 1
),
team_matches as (
  select defending_team_id as team_id, league_id, season_id, count(distinct fixture_id) as matches_n
  from base
  group by 1, 2, 3
),
up_team as (
  insert into public.ai_stats_team_shot_concession as t
    (team_id, league_id, season_id, matches_n, shots_conceded_pm, sot_conceded_pm,
     box_central_conceded_pm, box_wide_conceded_pm, outside_conceded_pm,
     sot_rate_allowed, xg_per_shot_allowed, refreshed_at)
  select
    b.defending_team_id, b.league_id, b.season_id, tm.matches_n,
    count(*)::numeric / tm.matches_n,
    sum(b.is_sot)::numeric / tm.matches_n,
    sum((b.zone = 'box_central')::int)::numeric / tm.matches_n,
    sum((b.zone = 'box_wide')::int)::numeric / tm.matches_n,
    sum((b.zone = 'outside')::int)::numeric / tm.matches_n,
    avg(b.is_sot)::numeric,
    avg(b.xg)::numeric,
    now()
  from base b
  join team_matches tm
    on tm.team_id = b.defending_team_id
   and tm.league_id = b.league_id
   and tm.season_id = b.season_id
  group by b.defending_team_id, b.league_id, b.season_id, tm.matches_n
  having tm.matches_n >= 3
  on conflict (team_id, league_id, season_id) do update set
    matches_n = excluded.matches_n,
    shots_conceded_pm = excluded.shots_conceded_pm,
    sot_conceded_pm = excluded.sot_conceded_pm,
    box_central_conceded_pm = excluded.box_central_conceded_pm,
    box_wide_conceded_pm = excluded.box_wide_conceded_pm,
    outside_conceded_pm = excluded.outside_conceded_pm,
    sot_rate_allowed = excluded.sot_rate_allowed,
    xg_per_shot_allowed = excluded.xg_per_shot_allowed,
    refreshed_at = now()
  returning 1
),
league_matches as (
  select league_id, season_id, count(distinct fixture_id) as matches_n
  from base
  group by 1, 2
),
up_league as (
  insert into public.ai_stats_league_shot_zone_averages as t
    (league_id, season_id, matches_n, box_central_pm, box_wide_pm, outside_pm, shots_pm, sot_rate, refreshed_at)
  select
    b.league_id, b.season_id, lm.matches_n,
    sum((b.zone = 'box_central')::int)::numeric / (2 * lm.matches_n),
    sum((b.zone = 'box_wide')::int)::numeric / (2 * lm.matches_n),
    sum((b.zone = 'outside')::int)::numeric / (2 * lm.matches_n),
    count(*)::numeric / (2 * lm.matches_n),
    avg(b.is_sot)::numeric,
    now()
  from base b
  join league_matches lm
    on lm.league_id = b.league_id
   and lm.season_id = b.season_id
  group by b.league_id, b.season_id, lm.matches_n
  having lm.matches_n >= 30
  on conflict (league_id, season_id) do update set
    matches_n = excluded.matches_n,
    box_central_pm = excluded.box_central_pm,
    box_wide_pm = excluded.box_wide_pm,
    outside_pm = excluded.outside_pm,
    shots_pm = excluded.shots_pm,
    sot_rate = excluded.sot_rate,
    refreshed_at = now()
  returning 1
)
select jsonb_build_object(
  'player_profiles', (select count(*) from up_player),
  'team_concessions', (select count(*) from up_team),
  'league_zone_rows', (select count(*) from up_league)
);
$$;

-- Manutenzione giornaliera: aggiungo il refresh shotmap
create or replace function public.fn_ai_stats_daily_maintenance()
returns jsonb
language plpgsql
as $$
declare
  v_avg jsonb;
  v_zones jsonb;
  v_cal jsonb := null;
  v_active_at timestamptz;
  v_new_settled integer := 0;
begin
  v_avg := public.refresh_ai_stats_league_averages();
  v_zones := public.refresh_ai_stats_shot_zone_caches();

  select activated_at into v_active_at
  from public.prediction_calibration_runs
  where raw_model_version = 'ai_stats_v2' and status = 'active'
  order by activated_at desc nulls last, created_at desc
  limit 1;

  select count(*) into v_new_settled
  from public.prediction_emissions
  where raw_model_version = 'ai_stats_v2'
    and settlement_status in ('win','loss')
    and coalesce(settled_at, last_updated) > coalesce(v_active_at, '-infinity'::timestamptz);

  if v_new_settled >= 400 then
    v_cal := public.rebuild_prediction_calibration_buckets_for_model_v3(
      'ai_stats_v2', 80, 0.10, 120, 150, true, 250, 5);
  end if;

  return jsonb_build_object(
    'league_averages', v_avg,
    'shot_zone_caches', v_zones,
    'new_settled_since_active_run', v_new_settled,
    'calibration_rebuild', v_cal
  );
end;
$$;

select public.refresh_ai_stats_shot_zone_caches();;
