create or replace function public.get_league_team_cross_averages(
  p_league_id integer
)
returns table (
  team_id integer,
  team_name text,
  team_logo_url text,
  sample_matches integer,
  crosses_avg double precision
)
language sql
stable
set search_path = public
as $$
  with finished_fixtures as (
    select
      f.id::integer as fixture_id,
      f.home_team_id::integer as home_team_id,
      f.away_team_id::integer as away_team_id
    from public.fixtures f
    where f.league_id = p_league_id
      and f.status in ('FT', 'AET', 'PEN')
      and f.home_team_id is not null
      and f.away_team_id is not null
  ),
  team_cross_rows as (
    select
      ff.home_team_id as team_id,
      ms.total_crosses_home::double precision as crosses_value
    from finished_fixtures ff
    join public.match_statistics ms
      on ms.fixture_id = ff.fixture_id
    where ms.total_crosses_home is not null

    union all

    select
      ff.away_team_id as team_id,
      ms.total_crosses_away::double precision as crosses_value
    from finished_fixtures ff
    join public.match_statistics ms
      on ms.fixture_id = ff.fixture_id
    where ms.total_crosses_away is not null
  )
  select
    tcr.team_id::integer as team_id,
    t.name as team_name,
    t.logo as team_logo_url,
    count(*)::integer as sample_matches,
    avg(tcr.crosses_value)::double precision as crosses_avg
  from team_cross_rows tcr
  left join public.teams t
    on t.id = tcr.team_id
  group by tcr.team_id, t.name, t.logo
  order by crosses_avg desc, tcr.team_id asc;
$$;

comment on function public.get_league_team_cross_averages(integer) is
  'Read model for league team cross averages. Returns factual team/sample/average rows for completed fixtures in one league; sorting labels, fallback logos, and UI presentation remain in TypeScript.';

create index if not exists fixtures_league_team_cross_averages_lookup_idx
  on public.fixtures (league_id, id, home_team_id, away_team_id)
  where status in ('FT', 'AET', 'PEN')
    and home_team_id is not null
    and away_team_id is not null;

grant execute on function public.get_league_team_cross_averages(integer) to anon;
grant execute on function public.get_league_team_cross_averages(integer) to authenticated;
grant execute on function public.get_league_team_cross_averages(integer) to service_role;
