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
  option_source as (
    select distinct
      lt.league_id::integer as league_id,
      lt.season_id::integer as season_id,
      league.name as league_name,
      league.current_season_id,
      league.current_season_name,
      league.sub_type,
      season.name as season_name,
      season.starting_at as season_starting_at,
      season.ending_at as season_ending_at,
      (coalesce(season.current, false) or lt.season_id = league.current_season_id) as is_current_season
    from public.league_teams lt
    join player_row pr
      on pr.team_id = lt.team_id
    join public.leagues league
      on league.id = lt.league_id
    left join public.seasons season
      on season.id = lt.season_id
      and season.league_id = lt.league_id
    where lt.league_id <> 1371
      and lt.league_id is not null
      and lt.season_id is not null
      and (
        exists (
          select 1
          from public.player_general_stats pgs
          where pgs.player_id = pr.id
            and pgs.team_id = pr.team_id
            and pgs.league_id = lt.league_id
            and pgs.season_id = lt.season_id
        )
        or exists (
          select 1
          from public.lineups l
          join public.fixtures f
            on f.id = l.fixture_id
          where l.player_id = pr.id
            and l.team_id = pr.team_id
            and f.league_id = lt.league_id
            and f.season_id = lt.season_id
        )
        or exists (
          select 1
          from public.player_stats_match psm
          join public.fixtures f
            on f.id = psm.fixture_id
          where psm.player_id = pr.id
            and f.league_id = lt.league_id
            and f.season_id = lt.season_id
            and (
              psm.player_team_id = pr.team_id
              or (
                psm.player_team_id is null
                and (f.home_team_id = pr.team_id or f.away_team_id = pr.team_id)
              )
            )
        )
        or exists (
          select 1
          from public.sidelined s
          join public.fixtures f
            on f.id = s.fixture_id
          where s.player_id = pr.id
            and s.team_id = pr.team_id
            and f.league_id = lt.league_id
            and f.season_id = lt.season_id
        )
      )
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
  'Read model for player route header. Returns player identity, team color facts, and player-populated competition-season options; labels and header rendering remain in TypeScript.';

grant execute on function public.get_player_header(integer) to anon;
grant execute on function public.get_player_header(integer) to authenticated;
grant execute on function public.get_player_header(integer) to service_role;

drop function if exists public.get_player_form_matches(integer, integer, integer[], integer, integer);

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
    cross join scope_state ss
    where p_team_id is not null
      and p_team_id > 0
      and (f.home_team_id = p_team_id or f.away_team_id = p_team_id)
      and f.date is not null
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
          from scoped_team_fixtures stf
          where stf.season_id = p_season_id
        ) then true
        else false
      end as use_requested_season
    from scope_state ss
  ),
  effective_team_fixtures as (
    select
      stf.*
    from scoped_team_fixtures stf
    cross join scope_state ss
    cross join season_scope_state sss
    where ss.has_scope_pairs
      or p_season_id is null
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

comment on function public.get_player_form_matches(integer, integer, integer[], integer, integer, jsonb) is
  'Read model for player form matches. Supports exact league-season scope pairs for multi-season player profile filtering; appearance labels and UI presentation remain in TypeScript.';

grant execute on function public.get_player_form_matches(integer, integer, integer[], integer, integer, jsonb) to anon;
grant execute on function public.get_player_form_matches(integer, integer, integer[], integer, integer, jsonb) to authenticated;
grant execute on function public.get_player_form_matches(integer, integer, integer[], integer, integer, jsonb) to service_role;

drop function if exists public.get_player_synopsis_summary(integer, text, integer[], integer, integer);

create or replace function public.get_player_synopsis_summary(
  p_player_id integer,
  p_scope_mode text default 'all',
  p_league_ids integer[] default null,
  p_single_league_id integer default null,
  p_single_season_id integer default null,
  p_scope_pairs jsonb default null
)
returns table (
  overview jsonb,
  general_stats jsonb,
  season_stats jsonb,
  sidelined_count integer,
  used_season_fallback boolean,
  missing_flags jsonb
)
language sql
stable
set search_path = public
as $$
  with normalized_args as (
    select
      case
        when lower(coalesce(p_scope_mode, 'all')) = 'single' then 'single'
        else 'all'
      end as scope_mode,
      case
        when p_player_id is not null and p_player_id > 0 then p_player_id
        else null
      end as player_id,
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
      ) as league_ids
  ),
  requested_scope_pairs as (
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
  scope_pair_state as (
    select exists (select 1 from requested_scope_pairs) as has_scope_pairs
  ),
  general_source_rows as (
    select
      pgs.player_id::integer as player_id,
      pgs.league_id::integer as league_id,
      pgs.season_id::integer as season_id,
      pgs.matches_played::integer as matches_played,
      pgs.minutes_played_avg::numeric as minutes_played_avg,
      pgs.rating_avg::numeric as rating_avg,
      pgs.goals_avg::numeric as goals_avg,
      pgs.expected_goals_avg::numeric as expected_goals_avg,
      pgs.assists_avg::numeric as assists_avg,
      pgs.expected_assists_avg::numeric as expected_assists_avg,
      pgs.shots_total_avg::numeric as shots_total_avg,
      pgs.shots_on_target_avg::numeric as shots_on_target_avg,
      pgs.shots_off_target_avg::numeric as shots_off_target_avg,
      pgs.key_passes_avg::numeric as key_passes_avg,
      pgs.big_chances_created_avg::numeric as big_chances_created_avg,
      pgs.big_chances_missed_avg::numeric as big_chances_missed_avg,
      pgs.accurate_passes_percentage_avg::numeric as accurate_passes_percentage_avg,
      pgs.passes_avg::numeric as passes_avg,
      pgs.passes_in_final_third_avg::numeric as passes_in_final_third_avg,
      pgs.dribble_attempts_avg::numeric as dribble_attempts_avg,
      pgs.successful_dribbles_avg::numeric as successful_dribbles_avg,
      pgs.interceptions_avg::numeric as interceptions_avg,
      pgs.tackles_avg::numeric as tackles_avg,
      pgs.tackles_won_avg::numeric as tackles_won_avg,
      pgs.duels_won_avg::numeric as duels_won_avg,
      pgs.duels_lost_avg::numeric as duels_lost_avg,
      pgs.total_duels_avg::numeric as total_duels_avg,
      pgs.aerials_won_avg::numeric as aerials_won_avg,
      pgs.aerials_lost_avg::numeric as aerials_lost_avg,
      pgs.fouls_avg::numeric as fouls_avg,
      pgs.fouls_drawn_avg::numeric as fouls_drawn_avg,
      pgs.dribbled_past_avg::numeric as dribbled_past_avg,
      pgs.clearances_avg::numeric as clearances_avg,
      pgs.long_balls_avg::numeric as long_balls_avg,
      pgs.long_balls_won_avg::numeric as long_balls_won_avg,
      pgs.backward_passes_avg::numeric as backward_passes_avg,
      pgs.dispossessed_avg::numeric as dispossessed_avg,
      pgs.possession_lost_avg::numeric as possession_lost_avg,
      pgs.ball_recovery_avg::numeric as ball_recovery_avg,
      pgs.saves_avg::numeric as saves_avg,
      pgs.cleansheets_avg::numeric as cleansheets_avg,
      pgs.goals_conceded_avg::numeric as goals_conceded_avg,
      pgs.expected_goals_prevented_avg::numeric as expected_goals_prevented_avg,
      pgs.total_goals::numeric as total_goals,
      pgs.total_assists::numeric as total_assists,
      pgs.total_saves::numeric as total_saves,
      pgs.total_cleansheets::numeric as total_cleansheets,
      pgs.total_yellow_cards::numeric as total_yellow_cards,
      pgs.total_red_cards::numeric as total_red_cards
    from public.player_general_stats pgs
    cross join normalized_args na
    cross join scope_pair_state sps
    where na.player_id is not null
      and pgs.player_id = na.player_id
      and (
        (
          sps.has_scope_pairs
          and exists (
            select 1
            from requested_scope_pairs rsp
            where rsp.league_id = pgs.league_id
              and rsp.season_id = pgs.season_id
          )
        )
        or (
          not sps.has_scope_pairs
          and (
            (
              na.scope_mode = 'single'
              and (
                na.single_league_id is null
                or pgs.league_id = na.single_league_id
              )
            )
            or (
              na.scope_mode <> 'single'
              and (
                coalesce(array_length(na.league_ids, 1), 0) = 0
                or pgs.league_id = any(na.league_ids)
              )
            )
          )
        )
      )
  ),
  general_season_state as (
    select
      case
        when sps.has_scope_pairs then true
        when na.scope_mode <> 'single' or na.single_season_id is null then true
        when exists (
          select 1
          from general_source_rows gsr
          where gsr.season_id = na.single_season_id
        ) then true
        else false
      end as use_requested_season
    from normalized_args na
    cross join scope_pair_state sps
  ),
  selected_general_rows as (
    select gsr.*
    from general_source_rows gsr
    cross join normalized_args na
    cross join scope_pair_state sps
    cross join general_season_state gss
    where sps.has_scope_pairs
      or na.scope_mode <> 'single'
      or na.single_season_id is null
      or not gss.use_requested_season
      or gsr.season_id = na.single_season_id
  ),
  selected_general_scopes as (
    select distinct
      league_id,
      season_id
    from selected_general_rows
    where league_id is not null
      and season_id is not null
  ),
  general_aggregate as (
    select
      count(sgr.player_id)::integer as row_count,
      case
        when na.scope_mode = 'single' then na.single_league_id
        else min(sgr.league_id)
      end::integer as league_id,
      case
        when na.scope_mode = 'single' and na.single_season_id is not null then na.single_season_id
        else max(sgr.season_id)
      end::integer as season_id,
      coalesce(sum(coalesce(sgr.matches_played, 0)), 0)::integer as matches_played,
      coalesce(sum(coalesce(sgr.total_goals, 0)), 0)::integer as total_goals,
      coalesce(sum(coalesce(sgr.total_assists, 0)), 0)::integer as total_assists,
      coalesce(sum(coalesce(sgr.total_saves, 0)), 0)::integer as total_saves,
      coalesce(sum(coalesce(sgr.total_cleansheets, 0)), 0)::integer as total_cleansheets,
      coalesce(sum(coalesce(sgr.total_yellow_cards, 0)), 0)::integer as total_yellow_cards,
      coalesce(sum(coalesce(sgr.total_red_cards, 0)), 0)::integer as total_red_cards
    from normalized_args na
    left join selected_general_rows sgr
      on true
    group by na.scope_mode, na.single_league_id, na.single_season_id
  ),
  starts_aggregate as (
    select count(distinct l.fixture_id)::integer as total_starts
    from normalized_args na
    join public.lineups l
      on na.player_id is not null
      and l.player_id = na.player_id
      and l.type_id = 11
    join public.fixtures f
      on f.id = l.fixture_id
    join selected_general_scopes sgs
      on sgs.league_id = f.league_id
      and sgs.season_id = f.season_id
  ),
  general_metric_rows as (
    select
      metric.metric_key,
      metric.metric_value,
      greatest(coalesce(sgr.matches_played, 0), 1)::numeric as metric_weight
    from selected_general_rows sgr
    cross join lateral (
      values
        ('minutes_played_avg', sgr.minutes_played_avg),
        ('rating_avg', sgr.rating_avg),
        ('goals_avg', sgr.goals_avg),
        ('expected_goals_avg', sgr.expected_goals_avg),
        ('assists_avg', sgr.assists_avg),
        ('expected_assists_avg', sgr.expected_assists_avg),
        ('shots_total_avg', sgr.shots_total_avg),
        ('shots_on_target_avg', sgr.shots_on_target_avg),
        ('shots_off_target_avg', sgr.shots_off_target_avg),
        ('key_passes_avg', sgr.key_passes_avg),
        ('big_chances_created_avg', sgr.big_chances_created_avg),
        ('big_chances_missed_avg', sgr.big_chances_missed_avg),
        ('accurate_passes_percentage_avg', sgr.accurate_passes_percentage_avg),
        ('passes_avg', sgr.passes_avg),
        ('passes_in_final_third_avg', sgr.passes_in_final_third_avg),
        ('dribble_attempts_avg', sgr.dribble_attempts_avg),
        ('successful_dribbles_avg', sgr.successful_dribbles_avg),
        ('interceptions_avg', sgr.interceptions_avg),
        ('tackles_avg', sgr.tackles_avg),
        ('tackles_won_avg', sgr.tackles_won_avg),
        ('duels_won_avg', sgr.duels_won_avg),
        ('duels_lost_avg', sgr.duels_lost_avg),
        ('total_duels_avg', sgr.total_duels_avg),
        ('aerials_won_avg', sgr.aerials_won_avg),
        ('aerials_lost_avg', sgr.aerials_lost_avg),
        ('fouls_avg', sgr.fouls_avg),
        ('fouls_drawn_avg', sgr.fouls_drawn_avg),
        ('dribbled_past_avg', sgr.dribbled_past_avg),
        ('clearances_avg', sgr.clearances_avg),
        ('long_balls_avg', sgr.long_balls_avg),
        ('long_balls_won_avg', sgr.long_balls_won_avg),
        ('backward_passes_avg', sgr.backward_passes_avg),
        ('dispossessed_avg', sgr.dispossessed_avg),
        ('possession_lost_avg', sgr.possession_lost_avg),
        ('ball_recovery_avg', sgr.ball_recovery_avg),
        ('saves_avg', sgr.saves_avg),
        ('cleansheets_avg', sgr.cleansheets_avg),
        ('goals_conceded_avg', sgr.goals_conceded_avg),
        ('expected_goals_prevented_avg', sgr.expected_goals_prevented_avg)
    ) as metric(metric_key, metric_value)
    where metric.metric_value is not null
  ),
  weighted_general_metrics as (
    select
      gmr.metric_key,
      (sum(gmr.metric_value * gmr.metric_weight) / nullif(sum(gmr.metric_weight), 0))::numeric
        as metric_value
    from general_metric_rows gmr
    group by gmr.metric_key
  ),
  general_metric_map as (
    select coalesce(jsonb_object_agg(wgm.metric_key, wgm.metric_value), '{}'::jsonb) as metrics
    from weighted_general_metrics wgm
  ),
  sidelined_source_rows as (
    select
      s.fixture_id::integer as fixture_id,
      f.league_id::integer as league_id,
      f.season_id::integer as season_id
    from public.sidelined s
    join public.fixtures f
      on f.id = s.fixture_id
    cross join normalized_args na
    cross join scope_pair_state sps
    where na.player_id is not null
      and s.player_id = na.player_id
      and (
        (
          sps.has_scope_pairs
          and exists (
            select 1
            from requested_scope_pairs rsp
            where rsp.league_id = f.league_id
              and rsp.season_id = f.season_id
          )
        )
        or (
          not sps.has_scope_pairs
          and (
            (
              na.scope_mode = 'single'
              and (
                na.single_league_id is null
                or f.league_id = na.single_league_id
              )
            )
            or (
              na.scope_mode <> 'single'
              and (
                coalesce(array_length(na.league_ids, 1), 0) = 0
                or f.league_id = any(na.league_ids)
              )
            )
          )
        )
      )
  ),
  sidelined_season_state as (
    select
      case
        when sps.has_scope_pairs then true
        when na.scope_mode <> 'single' or na.single_season_id is null then true
        when exists (
          select 1
          from sidelined_source_rows ssr
          where ssr.season_id = na.single_season_id
        ) then true
        else false
      end as use_requested_season
    from normalized_args na
    cross join scope_pair_state sps
  ),
  selected_sidelined_rows as (
    select ssr.*
    from sidelined_source_rows ssr
    cross join normalized_args na
    cross join scope_pair_state sps
    cross join sidelined_season_state sss
    where sps.has_scope_pairs
      or na.scope_mode <> 'single'
      or na.single_season_id is null
      or not sss.use_requested_season
      or ssr.season_id = na.single_season_id
  ),
  sidelined_aggregate as (
    select count(*)::integer as sidelined_count
    from selected_sidelined_rows
  ),
  fallback_flags as (
    select
      (
        not sps.has_scope_pairs
        and na.scope_mode = 'single'
        and na.single_season_id is not null
        and (
          not gss.use_requested_season
          or not sss.use_requested_season
        )
      ) as used_season_fallback
    from normalized_args na
    cross join scope_pair_state sps
    cross join general_season_state gss
    cross join sidelined_season_state sss
  )
  select
    case
      when ga.row_count > 0 then jsonb_build_object(
        'league_id', ga.league_id,
        'season_id', ga.season_id,
        'matches_played', ga.matches_played,
        'minutes_played_avg', (gmm.metrics ->> 'minutes_played_avg')::numeric,
        'rating_avg', (gmm.metrics ->> 'rating_avg')::numeric,
        'goals_avg', (gmm.metrics ->> 'goals_avg')::numeric,
        'assists_avg', (gmm.metrics ->> 'assists_avg')::numeric,
        'saves_avg', (gmm.metrics ->> 'saves_avg')::numeric,
        'total_goals', ga.total_goals,
        'total_assists', ga.total_assists,
        'total_saves', ga.total_saves,
        'total_cleansheets', ga.total_cleansheets,
        'total_starts', coalesce(sta.total_starts, 0),
        'total_yellow_cards', ga.total_yellow_cards,
        'total_red_cards', ga.total_red_cards
      )
      else null
    end as overview,
    case
      when ga.row_count > 0 then
        gmm.metrics || jsonb_build_object(
          'league_id', ga.league_id,
          'season_id', ga.season_id,
          'matches_played', ga.matches_played,
          'total_saves', ga.total_saves,
          'total_cleansheets', ga.total_cleansheets,
          'total_starts', coalesce(sta.total_starts, 0),
          'total_yellow_cards', ga.total_yellow_cards,
          'total_red_cards', ga.total_red_cards
        )
      else null
    end as general_stats,
    case
      when ga.row_count > 0 then jsonb_build_object(
        'league_id', ga.league_id,
        'season_id', ga.season_id,
        'matches_played', ga.matches_played,
        'total_goals', ga.total_goals,
        'total_assists', ga.total_assists,
        'total_saves', ga.total_saves,
        'total_cleansheets', ga.total_cleansheets,
        'total_starts', coalesce(sta.total_starts, 0),
        'total_yellow_cards', ga.total_yellow_cards,
        'total_red_cards', ga.total_red_cards
      )
      else null
    end as season_stats,
    coalesce(sa.sidelined_count, 0)::integer as sidelined_count,
    ff.used_season_fallback,
    jsonb_build_object(
      'overview', ga.row_count = 0,
      'general_stats', ga.row_count = 0,
      'season_stats', ga.row_count = 0
    ) as missing_flags
  from general_aggregate ga
  cross join starts_aggregate sta
  cross join general_metric_map gmm
  cross join sidelined_aggregate sa
  cross join fallback_flags ff;
$$;

comment on function public.get_player_synopsis_summary(
  integer,
  text,
  integer[],
  integer,
  integer,
  jsonb
) is
  'Read model for player synopsis summary. Supports exact league-season scope pairs for multi-season player profile filtering; labels, formatting, pros/cons copy, and UI rendering remain in TypeScript.';

grant execute on function public.get_player_synopsis_summary(integer, text, integer[], integer, integer, jsonb) to anon;
grant execute on function public.get_player_synopsis_summary(integer, text, integer[], integer, integer, jsonb) to authenticated;
grant execute on function public.get_player_synopsis_summary(integer, text, integer[], integer, integer, jsonb) to service_role;;
