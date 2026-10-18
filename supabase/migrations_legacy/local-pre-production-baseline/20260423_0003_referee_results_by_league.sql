create or replace function public.referee_results_by_league(league_id integer)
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

create index if not exists fixtures_league_referee_results_lookup_idx
  on public.fixtures (league_id, referee_id)
  where referee_id is not null
    and status in ('FT', 'AET', 'PEN')
    and score_home is not null
    and score_away is not null;

grant execute on function public.referee_results_by_league(integer) to anon;
grant execute on function public.referee_results_by_league(integer) to authenticated;
grant execute on function public.referee_results_by_league(integer) to service_role;
