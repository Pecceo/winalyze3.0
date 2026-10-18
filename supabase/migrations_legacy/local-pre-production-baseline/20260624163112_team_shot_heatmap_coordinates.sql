create index if not exists idx_ballcoordinates_fixture_team_valid_shots
  on public.ballcoordinates (fixture_id, team_id)
  where shottype is not null
    and playercoordinates_x is not null
    and playercoordinates_y is not null;

create or replace function public.get_team_shot_heatmap_coordinates(
  p_team_id integer,
  p_scope_mode text default 'all',
  p_league_ids integer[] default null,
  p_single_league_id integer default null,
  p_single_season_id integer default null,
  p_direction text default 'for'
)
returns table (
  shot_id integer,
  playercoordinates_x double precision,
  playercoordinates_y double precision,
  shottype text,
  fixture_id integer,
  shooting_team_id integer,
  league_id integer,
  season_id integer,
  is_against boolean,
  used_season_fallback boolean
)
language sql
stable
set search_path = public
as $$
  with params as (
    select
      case when p_team_id is not null and p_team_id > 0 then p_team_id else null end as team_id,
      case when lower(coalesce(p_scope_mode, 'all')) = 'single' then 'single' else 'all' end as scope_mode,
      case
        when p_single_league_id is not null and p_single_league_id > 0 then p_single_league_id
        else null
      end as single_league_id,
      case
        when p_single_season_id is not null and p_single_season_id > 0 then p_single_season_id
        else null
      end as single_season_id,
      array(
        select distinct requested.league_id
        from unnest(coalesce(p_league_ids, array[]::integer[])) as requested(league_id)
        where requested.league_id is not null
          and requested.league_id > 0
      ) as league_ids,
      case
        when lower(coalesce(p_direction, 'for')) in ('against', 'conceded') then 'against'
        else 'for'
      end as direction
  ),
  source_fixtures as (
    select
      f.id::integer as fixture_id,
      f.league_id::integer as league_id,
      f.season_id::integer as season_id,
      f.home_team_id::integer as home_team_id,
      f.away_team_id::integer as away_team_id
    from public.fixtures f
    cross join params p
    where p.team_id is not null
      and (f.home_team_id = p.team_id or f.away_team_id = p.team_id)
      and f.home_team_id is not null
      and f.away_team_id is not null
      and (
        (
          p.scope_mode = 'single'
          and p.single_league_id is not null
          and f.league_id = p.single_league_id
        )
        or (
          p.scope_mode <> 'single'
          and (
            coalesce(array_length(p.league_ids, 1), 0) = 0
            or f.league_id = any(p.league_ids)
          )
        )
      )
  ),
  season_state as (
    select
      case
        when p.scope_mode <> 'single' or p.single_season_id is null then false
        when exists (
          select 1
          from source_fixtures sf
          where sf.season_id = p.single_season_id
        ) then true
        else false
      end as use_requested_season
    from params p
  ),
  selected_fixtures as (
    select sf.*
    from source_fixtures sf
    cross join params p
    cross join season_state ss
    where p.scope_mode <> 'single'
      or p.single_season_id is null
      or not ss.use_requested_season
      or sf.season_id = p.single_season_id
  ),
  shot_rows as (
    select
      bc.id::integer as shot_id,
      bc.playercoordinates_x::double precision as playercoordinates_x,
      bc.playercoordinates_y::double precision as playercoordinates_y,
      bc.shottype::text as shottype,
      sf.fixture_id,
      bc.team_id::integer as shooting_team_id,
      sf.league_id,
      sf.season_id
    from selected_fixtures sf
    join public.ballcoordinates bc
      on bc.fixture_id = sf.fixture_id
    cross join params p
    where bc.shottype is not null
      and bc.playercoordinates_x is not null
      and bc.playercoordinates_y is not null
      and (
        (p.direction = 'for' and bc.team_id = p.team_id)
        or (
          p.direction = 'against'
          and bc.team_id is not null
          and bc.team_id <> p.team_id
          and (bc.team_id = sf.home_team_id or bc.team_id = sf.away_team_id)
        )
      )
  )
  select
    sr.shot_id,
    sr.playercoordinates_x,
    sr.playercoordinates_y,
    sr.shottype,
    sr.fixture_id,
    sr.shooting_team_id,
    sr.league_id,
    sr.season_id,
    (p.direction = 'against') as is_against,
    (
      p.scope_mode = 'single'
      and p.single_season_id is not null
      and not ss.use_requested_season
    ) as used_season_fallback
  from shot_rows sr
  cross join params p
  cross join season_state ss
  order by sr.fixture_id, sr.shot_id;
$$;

comment on function public.get_team_shot_heatmap_coordinates(integer, text, integer[], integer, integer, text) is
  'Read model for team shot heatmaps. Returns valid shot coordinates for shots taken by a team or conceded from opponent ballcoordinates within the requested competition scope; UI labels, KDE rendering, and summaries remain in TypeScript.';

revoke all on function public.get_team_shot_heatmap_coordinates(integer, text, integer[], integer, integer, text) from public;
grant execute on function public.get_team_shot_heatmap_coordinates(integer, text, integer[], integer, integer, text) to anon;
grant execute on function public.get_team_shot_heatmap_coordinates(integer, text, integer[], integer, integer, text) to authenticated;
grant execute on function public.get_team_shot_heatmap_coordinates(integer, text, integer[], integer, integer, text) to service_role;
