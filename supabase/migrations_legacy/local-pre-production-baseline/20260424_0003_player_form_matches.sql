create index if not exists idx_player_form_fixtures_home_scope
  on public.fixtures (home_team_id, league_id, season_id, date desc, id desc);

create index if not exists idx_player_form_fixtures_away_scope
  on public.fixtures (away_team_id, league_id, season_id, date desc, id desc);

create index if not exists idx_player_form_lineups_lookup
  on public.lineups (player_id, team_id, fixture_id, last_updated desc);

create index if not exists idx_player_form_stats_lookup
  on public.player_stats_match (player_id, fixture_id, updated_at desc, created_at desc);

create index if not exists idx_player_form_sidelined_lookup
  on public.sidelined (player_id, team_id, fixture_id, updated_at desc, created_at desc);

create or replace function public.get_player_form_matches(
  p_player_id integer,
  p_team_id integer,
  p_league_ids integer[] default null,
  p_season_id integer default null,
  p_limit_count integer default null
)
returns table (
  id integer,
  date timestamptz,
  status text,
  round text,
  league_id integer,
  season_id integer,
  home_team_id integer,
  away_team_id integer,
  score_home integer,
  score_away integer,
  home_team_name text,
  home_team_logo text,
  away_team_name text,
  away_team_logo text,
  lineup_type_id integer,
  rating double precision,
  minutes_played integer,
  sidelined_category text,
  sidelined_type_id integer,
  sidelined_type_name text
)
language sql
stable
set search_path = public
as $$
  with requested_leagues as (
    select distinct requested.league_id
    from unnest(coalesce(p_league_ids, array[]::integer[])) as requested(league_id)
    where requested.league_id is not null
      and requested.league_id > 0
  ),
  scoped_team_fixtures as (
    select
      f.id::integer as fixture_id,
      f.date as fixture_date,
      f.status as fixture_status,
      f.round as fixture_round,
      f.league_id::integer as league_id,
      f.season_id::integer as season_id,
      f.home_team_id::integer as home_team_id,
      f.away_team_id::integer as away_team_id,
      f.score_home::integer as score_home,
      f.score_away::integer as score_away
    from public.fixtures f
    where p_team_id is not null
      and p_team_id > 0
      and (f.home_team_id = p_team_id or f.away_team_id = p_team_id)
      and f.date is not null
      and f.home_team_id is not null
      and f.away_team_id is not null
      and (
        coalesce(array_length(p_league_ids, 1), 0) = 0
        or exists (
          select 1
          from requested_leagues rl
          where rl.league_id = f.league_id
        )
      )
  ),
  season_scope_state as (
    select
      case
        when p_season_id is null then false
        when exists (
          select 1
          from scoped_team_fixtures stf
          where stf.season_id = p_season_id
        ) then true
        else false
      end as use_requested_season
  ),
  effective_team_fixtures as (
    select
      stf.*
    from scoped_team_fixtures stf
    cross join season_scope_state sss
    where p_season_id is null
      or not sss.use_requested_season
      or stf.season_id = p_season_id
  ),
  ordered_finished_fixtures as (
    select
      etf.fixture_id,
      etf.fixture_date,
      etf.fixture_status,
      etf.fixture_round,
      etf.league_id,
      etf.season_id,
      etf.home_team_id,
      etf.away_team_id,
      etf.score_home,
      etf.score_away,
      row_number() over (
        order by etf.fixture_date desc nulls last, etf.fixture_id desc
      )::integer as row_num
    from effective_team_fixtures etf
    where etf.fixture_status = 'FT'
  ),
  selected_fixtures as (
    select
      offx.fixture_id,
      offx.fixture_date,
      offx.fixture_status,
      offx.fixture_round,
      offx.league_id,
      offx.season_id,
      offx.home_team_id,
      offx.away_team_id,
      offx.score_home,
      offx.score_away,
      offx.row_num
    from ordered_finished_fixtures offx
    where p_limit_count is null
      or p_limit_count < 1
      or offx.row_num <= p_limit_count
  ),
  lineups_by_fixture as (
    select
      l.fixture_id::integer as fixture_id,
      case
        when bool_or(coalesce(l.type_id, 0) = 11) then 11
        else max(l.type_id)::integer
      end as lineup_type_id
    from public.lineups l
    join selected_fixtures sf
      on sf.fixture_id = l.fixture_id
    where l.player_id = p_player_id
      and l.team_id = p_team_id
    group by l.fixture_id
  ),
  player_stats_by_fixture as (
    select distinct on (psm.fixture_id)
      psm.fixture_id::integer as fixture_id,
      psm.rating::double precision as rating,
      psm.minutes_played::integer as minutes_played
    from public.player_stats_match psm
    join selected_fixtures sf
      on sf.fixture_id = psm.fixture_id
    where psm.player_id = p_player_id
    order by
      psm.fixture_id,
      psm.updated_at desc nulls last,
      psm.created_at desc nulls last
  ),
  sidelined_by_fixture as (
    select distinct on (s.fixture_id)
      s.fixture_id::integer as fixture_id,
      s.category as sidelined_category,
      s.type_id::integer as sidelined_type_id,
      tt.name as sidelined_type_name
    from public.sidelined s
    join selected_fixtures sf
      on sf.fixture_id = s.fixture_id
    left join public.type tt
      on tt.id = s.type_id
    where s.player_id = p_player_id
      and s.team_id = p_team_id
    order by
      s.fixture_id,
      s.updated_at desc nulls last,
      s.created_at desc nulls last
  )
  select
    sf.fixture_id as id,
    sf.fixture_date as date,
    sf.fixture_status as status,
    sf.fixture_round as round,
    sf.league_id,
    sf.season_id,
    sf.home_team_id,
    sf.away_team_id,
    sf.score_home,
    sf.score_away,
    home_team.name as home_team_name,
    home_team.logo as home_team_logo,
    away_team.name as away_team_name,
    away_team.logo as away_team_logo,
    lbf.lineup_type_id,
    psf.rating,
    psf.minutes_played,
    sbf.sidelined_category,
    sbf.sidelined_type_id,
    sbf.sidelined_type_name
  from selected_fixtures sf
  left join public.teams home_team
    on home_team.id = sf.home_team_id
  left join public.teams away_team
    on away_team.id = sf.away_team_id
  left join lineups_by_fixture lbf
    on lbf.fixture_id = sf.fixture_id
  left join player_stats_by_fixture psf
    on psf.fixture_id = sf.fixture_id
  left join sidelined_by_fixture sbf
    on sbf.fixture_id = sf.fixture_id
  order by sf.row_num asc;
$$;

comment on function public.get_player_form_matches(integer, integer, integer[], integer, integer) is
  'Read model for player form matches. Returns factual finished-fixture rows plus lineup, stats, and sidelined facts for one player/team scope; appearance labels, injury translations, and UI presentation remain in TypeScript.';

grant execute on function public.get_player_form_matches(integer, integer, integer[], integer, integer) to anon;
grant execute on function public.get_player_form_matches(integer, integer, integer[], integer, integer) to authenticated;
grant execute on function public.get_player_form_matches(integer, integer, integer[], integer, integer) to service_role;
