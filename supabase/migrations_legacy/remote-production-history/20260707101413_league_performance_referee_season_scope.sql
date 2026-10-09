drop function if exists public.referees_by_league(integer);
drop function if exists public.referees_by_league(integer, integer);

create function public.referees_by_league(
  league_id integer,
  season_id integer default null::integer
)
returns table (
  id bigint,
  common_name text,
  country_id bigint,
  referee_statistics jsonb
)
language sql
stable
as $$
  with league_referees as (
    select distinct f.referee_id
    from public.fixtures f
    where f.league_id = referees_by_league.league_id
      and (referees_by_league.season_id is null or f.season_id = referees_by_league.season_id)
      and f.referee_id is not null
      and f.status in ('FT', 'AET', 'PEN')
  ),
  stats_scope as (
    select
      rs.referee_id,
      rs.league_id,
      case
        when referees_by_league.season_id is null then null::integer
        else max(rs.season_id)
      end as season_id,
      coalesce(sum(rs.matches_count), 0)::integer as matches_count,
      case
        when coalesce(sum(rs.matches_count), 0) > 0 then
          sum(coalesce(rs.avg_fouls_per_match, 0) * rs.matches_count)::double precision /
          sum(rs.matches_count)::double precision
        else null
      end as avg_fouls_per_match,
      case
        when coalesce(sum(rs.matches_count), 0) > 0 then
          sum(coalesce(rs.avg_yellow_cards_per_match, 0) * rs.matches_count)::double precision /
          sum(rs.matches_count)::double precision
        else null
      end as avg_yellow_cards_per_match,
      case
        when coalesce(sum(rs.matches_count), 0) > 0 then
          sum(coalesce(rs.avg_red_cards_per_match, 0) * rs.matches_count)::double precision /
          sum(rs.matches_count)::double precision
        else null
      end as avg_red_cards_per_match
    from public.referee_statistics rs
    where rs.league_id = referees_by_league.league_id
      and (referees_by_league.season_id is null or rs.season_id = referees_by_league.season_id)
    group by rs.referee_id, rs.league_id
  )
  select
    r.id,
    r.common_name,
    r.country_id,
    case
      when ss.referee_id is null then null
      else jsonb_build_object(
        'league_id', ss.league_id,
        'season_id', ss.season_id,
        'matches_count', ss.matches_count,
        'avg_fouls_per_match', ss.avg_fouls_per_match,
        'avg_yellow_cards_per_match', ss.avg_yellow_cards_per_match,
        'avg_red_cards_per_match', ss.avg_red_cards_per_match
      )
    end as referee_statistics
  from league_referees lr
  join public.referees r on r.id = lr.referee_id
  left join stats_scope ss on ss.referee_id = r.id
  order by r.common_name nulls last, r.id;
$$;

create index if not exists fixtures_league_season_referee_lookup_idx
  on public.fixtures (league_id, season_id, referee_id)
  where referee_id is not null
    and status in ('FT', 'AET', 'PEN');

create index if not exists referee_statistics_league_season_referee_lookup_idx
  on public.referee_statistics (league_id, season_id, referee_id);

grant execute on function public.referees_by_league(integer, integer) to anon;
grant execute on function public.referees_by_league(integer, integer) to authenticated;
grant execute on function public.referees_by_league(integer, integer) to service_role;

drop function if exists public.referee_results_by_league(integer);
drop function if exists public.referee_results_by_league(integer, integer);

create function public.referee_results_by_league(
  league_id integer,
  season_id integer default null::integer
)
returns table (
  referee_id bigint,
  matches_count integer,
  home_win_count integer,
  draw_count integer,
  away_win_count integer,
  home_win_pct double precision,
  draw_pct double precision,
  away_win_pct double precision,
  league_total_matches integer,
  league_home_win_pct double precision,
  league_draw_pct double precision,
  league_away_win_pct double precision
)
language sql
stable
as $$
  with league_fixtures as (
    select
      f.referee_id,
      case when f.score_home > f.score_away then 1 else 0 end as home_win_count,
      case when f.score_home = f.score_away then 1 else 0 end as draw_count,
      case when f.score_home < f.score_away then 1 else 0 end as away_win_count
    from public.fixtures f
    where f.league_id = referee_results_by_league.league_id
      and (referee_results_by_league.season_id is null or f.season_id = referee_results_by_league.season_id)
      and f.status in ('FT', 'AET', 'PEN')
      and f.referee_id is not null
      and f.score_home is not null
      and f.score_away is not null
  ),
  league_totals as (
    select
      count(*)::integer as league_total_matches,
      coalesce(sum(home_win_count), 0)::integer as league_home_win_count,
      coalesce(sum(draw_count), 0)::integer as league_draw_count,
      coalesce(sum(away_win_count), 0)::integer as league_away_win_count
    from league_fixtures
  ),
  referee_totals as (
    select
      lf.referee_id,
      count(*)::integer as matches_count,
      coalesce(sum(lf.home_win_count), 0)::integer as home_win_count,
      coalesce(sum(lf.draw_count), 0)::integer as draw_count,
      coalesce(sum(lf.away_win_count), 0)::integer as away_win_count
    from league_fixtures lf
    group by lf.referee_id
  )
  select
    rt.referee_id,
    rt.matches_count,
    rt.home_win_count,
    rt.draw_count,
    rt.away_win_count,
    case
      when rt.matches_count > 0
        then (rt.home_win_count::double precision * 100.0) / rt.matches_count::double precision
      else 0
    end as home_win_pct,
    case
      when rt.matches_count > 0
        then (rt.draw_count::double precision * 100.0) / rt.matches_count::double precision
      else 0
    end as draw_pct,
    case
      when rt.matches_count > 0
        then (rt.away_win_count::double precision * 100.0) / rt.matches_count::double precision
      else 0
    end as away_win_pct,
    lt.league_total_matches,
    case
      when lt.league_total_matches > 0
        then
          (lt.league_home_win_count::double precision * 100.0) /
          lt.league_total_matches::double precision
      else 0
    end as league_home_win_pct,
    case
      when lt.league_total_matches > 0
        then
          (lt.league_draw_count::double precision * 100.0) /
          lt.league_total_matches::double precision
      else 0
    end as league_draw_pct,
    case
      when lt.league_total_matches > 0
        then
          (lt.league_away_win_count::double precision * 100.0) /
          lt.league_total_matches::double precision
      else 0
    end as league_away_win_pct
  from referee_totals rt
  cross join league_totals lt
  order by rt.matches_count desc, rt.referee_id;
$$;

create index if not exists fixtures_league_season_referee_results_lookup_idx
  on public.fixtures (league_id, season_id, referee_id)
  where referee_id is not null
    and status in ('FT', 'AET', 'PEN')
    and score_home is not null
    and score_away is not null;

grant execute on function public.referee_results_by_league(integer, integer) to anon;
grant execute on function public.referee_results_by_league(integer, integer) to authenticated;
grant execute on function public.referee_results_by_league(integer, integer) to service_role;;
