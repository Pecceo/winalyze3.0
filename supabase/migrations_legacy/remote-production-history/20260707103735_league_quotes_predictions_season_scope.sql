drop function if exists public.get_league_open_fixtures_with_odds(integer, integer);

create or replace function public.get_league_open_fixtures_with_odds(
  p_league_id integer,
  p_limit_count integer default null,
  p_season_id integer default null
)
returns table (
  id integer,
  league_id integer,
  season_id integer,
  date timestamptz,
  round text,
  status text,
  home_team_id integer,
  home_team_name text,
  home_team_logo text,
  away_team_id integer,
  away_team_name text,
  away_team_logo text
)
language sql
stable
set search_path = public
as $$
  with ordered_fixtures as (
    select
      f.id::integer as id,
      f.league_id::integer as league_id,
      f.season_id::integer as season_id,
      f.date as date,
      f.round as round,
      coalesce(f.status, 'NS') as status,
      home_team.id::integer as home_team_id,
      home_team.name as home_team_name,
      home_team.logo as home_team_logo,
      away_team.id::integer as away_team_id,
      away_team.name as away_team_name,
      away_team.logo as away_team_logo,
      row_number() over (
        order by f.date asc nulls last, f.id asc
      ) as row_num
    from public.fixtures f
    left join public.teams home_team
      on home_team.id = f.home_team_id
    left join public.teams away_team
      on away_team.id = f.away_team_id
    where f.league_id = p_league_id
      and (p_season_id is null or f.season_id = p_season_id)
      and (
        f.status is null
        or (
          upper(trim(f.status)) not in ('FT', 'AET', 'PEN', 'FTP')
          and upper(trim(f.status)) not like 'FT%'
        )
      )
      and exists (
        select 1
        from public.premium_odds po
        where po.fixture_id = f.id
          and po.stopped = false
      )
  )
  select
    ofx.id,
    ofx.league_id,
    ofx.season_id,
    ofx.date,
    ofx.round,
    ofx.status,
    ofx.home_team_id,
    ofx.home_team_name,
    ofx.home_team_logo,
    ofx.away_team_id,
    ofx.away_team_name,
    ofx.away_team_logo
  from ordered_fixtures ofx
  where p_limit_count is null
    or p_limit_count < 1
    or ofx.row_num <= p_limit_count
  order by ofx.row_num asc;
$$;

comment on function public.get_league_open_fixtures_with_odds(integer, integer, integer) is
  'Read model for league quotes match selection. Returns factual open fixtures with non-stopped premium odds, optionally scoped to a league season.';

grant execute on function public.get_league_open_fixtures_with_odds(integer, integer, integer) to anon;
grant execute on function public.get_league_open_fixtures_with_odds(integer, integer, integer) to authenticated;
grant execute on function public.get_league_open_fixtures_with_odds(integer, integer, integer) to service_role;;
