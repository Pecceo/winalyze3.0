-- Medie di lega per statistica (per shrink delle lambda e baseline arbitro).
create table if not exists public.ai_stats_league_averages (
  league_id integer not null,
  season_id integer not null,
  stat_key text not null,
  matches_n integer not null,
  avg_home_for numeric,
  avg_away_for numeric,
  avg_match_total numeric,
  refreshed_at timestamptz not null default now(),
  primary key (league_id, season_id, stat_key)
);

create or replace function public.refresh_ai_stats_league_averages()
returns jsonb
language sql
as $$
with src as (
  select f.league_id, f.season_id, ms.*
  from public.match_statistics ms
  join public.fixtures f on f.id = ms.fixture_id
  where upper(coalesce(f.status,'')) in ('FT','AET','PEN')
    and f.league_id is not null
    and f.season_id is not null
),
agg as (
  select
    league_id, season_id, s.stat_key,
    count(*) as matches_n,
    avg(s.home_v) as avg_home_for,
    avg(s.away_v) as avg_away_for,
    avg(s.home_v + s.away_v) as avg_match_total
  from src,
  lateral (values
    ('corners',         corners_home::numeric,          corners_away::numeric),
    ('cards',
      case when yellow_cards_home is null then null
           else yellow_cards_home + coalesce(red_cards_home,0) end::numeric,
      case when yellow_cards_away is null then null
           else yellow_cards_away + coalesce(red_cards_away,0) end::numeric),
    ('shots',           shots_home::numeric,            shots_away::numeric),
    ('shots_on_target', shots_on_target_home::numeric,  shots_on_target_away::numeric),
    ('tackles',         tackles_home::numeric,          tackles_away::numeric),
    ('offsides',        offsides_home::numeric,         offsides_away::numeric),
    ('fouls',           fouls_home::numeric,            fouls_away::numeric)
  ) as s(stat_key, home_v, away_v)
  where s.home_v is not null and s.away_v is not null
  group by 1,2,3
  having count(*) >= 20
),
up as (
  insert into public.ai_stats_league_averages as t
    (league_id, season_id, stat_key, matches_n, avg_home_for, avg_away_for, avg_match_total, refreshed_at)
  select league_id, season_id, stat_key, matches_n, avg_home_for, avg_away_for, avg_match_total, now()
  from agg
  on conflict (league_id, season_id, stat_key) do update set
    matches_n = excluded.matches_n,
    avg_home_for = excluded.avg_home_for,
    avg_away_for = excluded.avg_away_for,
    avg_match_total = excluded.avg_match_total,
    refreshed_at = now()
  returning 1
)
select jsonb_build_object('rows_upserted', (select count(*) from up));
$$;

select public.refresh_ai_stats_league_averages();;
