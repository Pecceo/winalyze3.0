create or replace function public.get_player_header(
  p_player_id integer
)
returns table (
  player jsonb,
  competition_options jsonb
)
language sql
stable
set search_path = public
as $$
  with normalized_args as (
    select
      case when p_player_id is not null and p_player_id > 0 then p_player_id else null end as player_id
  ),
  player_row as (
    select
      p.id,
      coalesce(nullif(p.display_name, ''), p.name) as display_name,
      p.image_path,
      p.captain,
      p.jersey,
      p.date_of_birth,
      p.start,
      p.end,
      p.height,
      p.weight,
      country.name as country_name,
      country.flag_image as country_flag_image,
      position_type.id as position_id,
      position_type.name as position_name,
      detailed_position_type.id as detailed_position_id,
      detailed_position_type.name as detailed_position_name,
      team.id as team_id,
      team.name as team_name,
      team.logo as team_logo,
      team.short_code as team_short_code,
      team.league_id as team_league_id,
      colors.primary_color as team_primary_color,
      colors.text_color as team_text_color
    from public.players p
    cross join normalized_args na
    left join public.countries country
      on country.id = p.country_id
    left join public.type position_type
      on position_type.id = p.position_id
    left join public.type detailed_position_type
      on detailed_position_type.id = p.detailed_position_id
    left join public.teams team
      on team.id = p.team_id
    left join public.team_colors colors
      on colors.id = team.id
    where na.player_id is not null
      and p.id = na.player_id
  ),
  option_facts as (
    select distinct
      source.league_id::integer as league_id,
      source.season_id::integer as season_id
    from (
      select
        pgs.league_id,
        pgs.season_id
      from public.player_general_stats pgs
      join player_row pr
        on pr.id = pgs.player_id
      union all
      select
        f.league_id,
        f.season_id
      from public.lineups l
      join player_row pr
        on pr.id = l.player_id
      join public.fixtures f
        on f.id = l.fixture_id
      union all
      select
        f.league_id,
        f.season_id
      from public.player_stats_match psm
      join player_row pr
        on pr.id = psm.player_id
      join public.fixtures f
        on f.id = psm.fixture_id
      union all
      select
        f.league_id,
        f.season_id
      from public.sidelined s
      join player_row pr
        on pr.id = s.player_id
      join public.fixtures f
        on f.id = s.fixture_id
    ) source
    where source.league_id is not null
      and source.season_id is not null
  ),
  option_source as (
    select distinct
      ofx.league_id,
      ofx.season_id,
      league.name as league_name,
      league.current_season_id,
      league.current_season_name,
      league.sub_type,
      season.name as season_name,
      season.starting_at as season_starting_at,
      season.ending_at as season_ending_at,
      (coalesce(season.current, false) or ofx.season_id = league.current_season_id) as is_current_season
    from option_facts ofx
    join public.leagues league
      on league.id = ofx.league_id
    left join public.seasons season
      on season.id = ofx.season_id
      and season.league_id = ofx.league_id
    where ofx.league_id <> 1371
      and ofx.league_id is not null
      and ofx.season_id is not null
  ),
  fallback_option as (
    select
      league.id::integer as league_id,
      league.current_season_id::integer as season_id,
      league.name as league_name,
      league.current_season_id,
      league.current_season_name,
      league.sub_type,
      season.name as season_name,
      season.starting_at as season_starting_at,
      season.ending_at as season_ending_at,
      (coalesce(season.current, false) or league.current_season_id = season.id) as is_current_season
    from player_row pr
    join public.leagues league
      on league.id = pr.team_league_id
    left join public.seasons season
      on season.id = league.current_season_id
      and season.league_id = league.id
    where pr.team_league_id is not null
      and pr.team_league_id <> 1371
      and league.current_season_id is not null
      and not exists (select 1 from option_source)
    limit 1
  ),
  options_union as (
    select * from option_source
    union all
    select * from fallback_option
  ),
  options_ordered as (
    select
      ou.*,
      case lower(coalesce(ou.sub_type, ''))
        when 'domestic' then 0
        when 'domestic_cup' then 1
        else 2
      end as type_priority
    from options_union ou
  )
  select
    jsonb_build_object(
      'id', pr.id,
      'display_name', pr.display_name,
      'image_path', pr.image_path,
      'captain', pr.captain,
      'jersey', pr.jersey,
      'date_of_birth', pr.date_of_birth,
      'start', pr.start,
      'end', pr.end,
      'height', pr.height,
      'weight', pr.weight,
      'country',
        case
          when pr.country_name is null and pr.country_flag_image is null then null
          else jsonb_build_object(
            'name', pr.country_name,
            'flag_image', pr.country_flag_image
          )
        end,
      'position',
        case
          when pr.position_id is null then null
          else jsonb_build_object(
            'id', pr.position_id,
            'name', pr.position_name
          )
        end,
      'detailed_position',
        case
          when pr.detailed_position_id is null then null
          else jsonb_build_object(
            'id', pr.detailed_position_id,
            'name', pr.detailed_position_name
          )
        end,
      'team',
        case
          when pr.team_id is null then null
          else jsonb_build_object(
            'id', pr.team_id,
            'name', pr.team_name,
            'logo', pr.team_logo,
            'shortCode', pr.team_short_code,
            'primaryColor', pr.team_primary_color,
            'textColor', pr.team_text_color
          )
        end
    ) as player,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'leagueId', oo.league_id,
            'leagueName', coalesce(nullif(btrim(oo.league_name), ''), 'League ' || oo.league_id::text),
            'seasonId', oo.season_id,
            'seasonName', coalesce(oo.season_name, oo.current_season_name),
            'subType', oo.sub_type,
            'isCurrentSeason', oo.is_current_season,
            'startingAt', oo.season_starting_at,
            'endingAt', oo.season_ending_at
          )
          order by
            oo.type_priority asc,
            oo.league_name asc,
            oo.is_current_season desc,
            oo.season_starting_at desc nulls last,
            oo.season_id desc nulls last
        )
        from options_ordered oo
      ),
      '[]'::jsonb
    ) as competition_options
  from player_row pr;
$$;

comment on function public.get_player_header(integer) is
  'Read model for player route header. Competition-season options are derived from the player career facts, not only from the current team.';

grant execute on function public.get_player_header(integer) to anon;
grant execute on function public.get_player_header(integer) to authenticated;
grant execute on function public.get_player_header(integer) to service_role;

create or replace function public.get_player_form_matches(
  p_player_id integer,
  p_team_id integer,
  p_league_ids integer[] default null,
  p_season_id integer default null,
  p_limit_count integer default null,
  p_scope_pairs jsonb default null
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
  requested_pairs as (
    select distinct
      pair.league_id,
      pair.season_id
    from jsonb_to_recordset(coalesce(p_scope_pairs, '[]'::jsonb)) as pair(
      league_id integer,
      season_id integer
    )
    where pair.league_id is not null
      and pair.league_id > 0
      and pair.season_id is not null
      and pair.season_id > 0
  ),
  scope_state as (
    select exists (select 1 from requested_pairs) as has_scope_pairs
  ),
  player_fixture_facts as (
    select distinct l.fixture_id::integer as fixture_id
    from public.lineups l
    where p_player_id is not null
      and p_player_id > 0
      and l.player_id = p_player_id
      and l.fixture_id is not null
    union
    select distinct psm.fixture_id::integer as fixture_id
    from public.player_stats_match psm
    where p_player_id is not null
      and p_player_id > 0
      and psm.player_id = p_player_id
      and psm.fixture_id is not null
    union
    select distinct s.fixture_id::integer as fixture_id
    from public.sidelined s
    where p_player_id is not null
      and p_player_id > 0
      and s.player_id = p_player_id
      and s.fixture_id is not null
  ),
  scoped_player_fixtures as (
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
    from player_fixture_facts pff
    join public.fixtures f
      on f.id = pff.fixture_id
    cross join scope_state ss
    where f.date is not null
      and f.home_team_id is not null
      and f.away_team_id is not null
      and (
        (
          ss.has_scope_pairs
          and exists (
            select 1
            from requested_pairs rp
            where rp.league_id = f.league_id
              and rp.season_id = f.season_id
          )
        )
        or (
          not ss.has_scope_pairs
          and (
            coalesce(array_length(p_league_ids, 1), 0) = 0
            or exists (
              select 1
              from requested_leagues rl
              where rl.league_id = f.league_id
            )
          )
        )
      )
  ),
  season_scope_state as (
    select
      case
        when ss.has_scope_pairs then true
        when p_season_id is null then false
        when exists (
          select 1
          from scoped_player_fixtures spf
          where spf.season_id = p_season_id
        ) then true
        else false
      end as use_requested_season
    from scope_state ss
  ),
  effective_player_fixtures as (
    select
      spf.*
    from scoped_player_fixtures spf
    cross join scope_state ss
    cross join season_scope_state sss
    where ss.has_scope_pairs
      or p_season_id is null
      or not sss.use_requested_season
      or spf.season_id = p_season_id
  ),
  ordered_finished_fixtures as (
    select
      epf.fixture_id,
      epf.fixture_date,
      epf.fixture_status,
      epf.fixture_round,
      epf.league_id,
      epf.season_id,
      epf.home_team_id,
      epf.away_team_id,
      epf.score_home,
      epf.score_away,
      row_number() over (
        order by epf.fixture_date desc nulls last, epf.fixture_id desc
      )::integer as row_num
    from effective_player_fixtures epf
    where epf.fixture_status = 'FT'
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

comment on function public.get_player_form_matches(integer, integer, integer[], integer, integer, jsonb) is
  'Read model for player form matches. Returns only fixtures where the player has lineup, match-stat, or sidelined facts; p_team_id is kept for API compatibility.';

grant execute on function public.get_player_form_matches(integer, integer, integer[], integer, integer, jsonb) to anon;
grant execute on function public.get_player_form_matches(integer, integer, integer[], integer, integer, jsonb) to authenticated;
grant execute on function public.get_player_form_matches(integer, integer, integer[], integer, integer, jsonb) to service_role;;
